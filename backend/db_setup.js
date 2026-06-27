const { Client } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const dbName = process.env.DB_DATABASE || 'yekatit_document_control';

// Connection details for template/postgres database to perform database creation
const postgresClientConfig = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'postgres', // connect to default database to create target db
};

// Seeding data
const documentTypes = [
  { code: 'PO', name: 'Policies', clause_number: 1 },
  { code: 'TSOP', name: 'Technical Standard Operating Procedures', clause_number: 2 },
  { code: 'TF', name: 'Technical Forms', clause_number: 3 },
  { code: 'MF', name: 'Managerial Forms', clause_number: 4 },
  { code: 'MSOP', name: 'Managerial Standard Operating Procedures', clause_number: 5 },
  { code: 'PR', name: 'Protocols', clause_number: 6 },
  { code: 'HN', name: 'Hospital Manuals', clause_number: 7 },
  { code: 'SM', name: 'Safety Manuals', clause_number: 8 },
  { code: 'GL', name: 'Guidelines', clause_number: 9 },
  { code: 'EMS', name: 'Emergency Medical Services', clause_number: 10 },
  { code: 'OMS', name: 'Outpatient Medical Services', clause_number: 11 },
  { code: 'IMS', name: 'Inpatient Medical Services', clause_number: 12 },
  { code: 'MJA', name: 'Managerial Job Aids', clause_number: 13 },
  { code: 'TJA', name: 'Technical Job Aids', clause_number: 14 },
  { code: 'MCH', name: 'Managerial Charts', clause_number: 15 },
  { code: 'TCH', name: 'Technical Charts', clause_number: 16 },
  { code: 'HQM', name: 'Hospital Quality Manual', clause_number: 17 },
  { code: 'JD', name: 'Job Description', clause_number: 18 },
  { code: 'RB', name: 'Reference Books', clause_number: 19 },
  { code: 'TM', name: 'Training Modules', clause_number: 20 },
  { code: 'MCL', name: 'Managerial Checklists', clause_number: 21 },
  { code: 'TCL', name: 'Technical Checklists', clause_number: 22 },
  { code: 'MSDS', name: 'Material Safety Data Sheets', clause_number: 23 },
  { code: 'STD', name: 'Standards', clause_number: 24 },
  { code: 'TKI', name: 'Test Kit Inserts', clause_number: 25 },
  { code: 'JL', name: 'Journals', clause_number: 26 }
];

const locationClauses = [
  { name: 'Quality', clause_number: 1 },
  { name: 'Human Resource', clause_number: 2 },
  { name: 'Finance', clause_number: 3 },
  { name: 'Operating Room', clause_number: 4 },
  { name: 'ICU', clause_number: 5 },
  { name: 'Medical Wards', clause_number: 6 },
  { name: 'Surgical Wards', clause_number: 7 },
  { name: 'OBGYN', clause_number: 8 },
  { name: 'Pediatric', clause_number: 9 },
  { name: 'Administrative', clause_number: 10 },
  { name: 'Emergency', clause_number: 11 },
  { name: 'Academic', clause_number: 12 },
  { name: 'Supportive Services', clause_number: 13 },
  { name: 'Pharmacy', clause_number: 14 },
  { name: 'Laboratory', clause_number: 15 }
];

const distributionSites = [
  { code: 'ASA', name: 'All Service Areas' },
  { code: 'MSA', name: 'Multiple Service Areas' },
  { code: 'OR', name: 'Operating Room' },
  { code: 'AIP', name: 'All Inpatient' },
  { code: 'AOP', name: 'All Outpatient' },
  { code: 'ICU', name: 'Intensive Care Unit' },
  { code: 'ER', name: 'Emergency Room' },
  { code: 'PHARM', name: 'Pharmacy' },
  { code: 'QD', name: 'Quality Department' },
  { code: 'PSO', name: 'Patient Safety Office' },
  { code: 'ASS', name: 'All Surgical Services' },
  { code: 'AMS', name: 'All Medical Services' },
  { code: 'APS', name: 'All Pediatric Services' },
  { code: 'SD', name: 'Surgical Department' },
  { code: 'MD', name: 'Medical Department' },
  { code: 'PD', name: 'Pediatric Department' },
  { code: 'OBGYN', name: 'Obstetrics and Gynecology' },
  { code: 'LAB', name: 'Laboratory' }
];

async function setup() {
  console.log(`Connecting to Postgres to verify/create database: ${dbName}...`);
  const initialClient = new Client(postgresClientConfig);
  try {
    await initialClient.connect();
    
    // Check if database exists
    const dbCheckRes = await initialClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );

    if (dbCheckRes.rowCount === 0) {
      console.log(`Database '${dbName}' not found. Creating it now...`);
      // CREATE DATABASE cannot run inside a transaction block, so running direct query
      await initialClient.query(`CREATE DATABASE ${dbName}`);
      console.log(`Database '${dbName}' created successfully.`);
    } else {
      console.log(`Database '${dbName}' already exists.`);
    }
  } catch (err) {
    console.error("Error checking/creating database:", err.message);
    process.exit(1);
  } finally {
    await initialClient.end();
  }

  // Connect to the newly verified/created database
  const targetClientConfig = {
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: dbName,
  };
  
  const client = new Client(targetClientConfig);
  try {
    await client.connect();
    console.log(`Connected to target database '${dbName}'. Setting up schema tables...`);

    // Drop tables if they exist in reverse order (for development setup)
    // In production, we'd use migrations, but for Phase 1 initialization, simple CREATE TABLE IF NOT EXISTS is perfect.
    
    // 1. Create USERS table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('Admin', 'User')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("- Created 'users' table.");

    // 2. Create DOCUMENT_TYPES table
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_types (
        id SERIAL PRIMARY KEY,
        code VARCHAR(10) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        clause_number INTEGER NOT NULL
      )
    `);
    console.log("- Created 'document_types' table.");

    // 3. Create LOCATION_CLAUSES table
    await client.query(`
      CREATE TABLE IF NOT EXISTS location_clauses (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        clause_number INTEGER NOT NULL
      )
    `);
    console.log("- Created 'location_clauses' table.");

    // 4. Create DISTRIBUTION_SITES table
    await client.query(`
      CREATE TABLE IF NOT EXISTS distribution_sites (
        id SERIAL PRIMARY KEY,
        code VARCHAR(10) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL
      )
    `);
    console.log("- Created 'distribution_sites' table.");

    // 5. Create DOCUMENTS table
    await client.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        document_number VARCHAR(100) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(10) NOT NULL REFERENCES document_types(code) ON UPDATE CASCADE,
        department VARCHAR(100) NOT NULL,
        version VARCHAR(20) NOT NULL,
        effective_date DATE NOT NULL,
        review_date DATE NOT NULL,
        location_clause VARCHAR(100) NOT NULL REFERENCES location_clauses(name) ON UPDATE CASCADE,
        distribution_site VARCHAR(10) NOT NULL REFERENCES distribution_sites(code) ON UPDATE CASCADE,
        location_clause_number INTEGER NOT NULL,
        document_type_clause_number INTEGER NOT NULL,
        serial_number INTEGER NOT NULL,
        physical_locations TEXT[] NOT NULL,
        author VARCHAR(100) NOT NULL,
        approver VARCHAR(100) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'Active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("- Created 'documents' table.");

    // 6. Create DOCUMENT_REVISIONS table
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_revisions (
        id SERIAL PRIMARY KEY,
        document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        version VARCHAR(20) NOT NULL,
        title VARCHAR(255) NOT NULL,
        effective_date DATE NOT NULL,
        review_date DATE NOT NULL,
        physical_locations TEXT[] NOT NULL,
        author VARCHAR(100) NOT NULL,
        approver VARCHAR(100) NOT NULL,
        description TEXT,
        status VARCHAR(50) NOT NULL,
        reason_for_change TEXT NOT NULL,
        changed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("- Created 'document_revisions' table.");

    // 7. Create DOCUMENT_COPIES table
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_copies (
        id SERIAL PRIMARY KEY,
        document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
        copy_number VARCHAR(50) NOT NULL,
        holder_name VARCHAR(100) NOT NULL,
        department VARCHAR(100) NOT NULL,
        location VARCHAR(255) NOT NULL,
        issue_date DATE NOT NULL,
        return_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (document_id, copy_number)
      )
    `);
    console.log("- Created 'document_copies' table.");

    // 8. Create SETTINGS table
    await client.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(50) PRIMARY KEY,
        value TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log("- Created 'settings' table.");

    // Seeding default admin account
    console.log("Seeding default admin user...");
    const adminUsername = 'admin';
    const adminPasswordPlain = 'admin123';
    const salt = await bcrypt.genSalt(10);
    const adminPasswordHashed = await bcrypt.hash(adminPasswordPlain, salt);

    const userCheck = await client.query("SELECT 1 FROM users WHERE username = $1", [adminUsername]);
    if (userCheck.rowCount === 0) {
      await client.query(
        "INSERT INTO users (username, password, role) VALUES ($1, $2, $3)",
        [adminUsername, adminPasswordHashed, 'Admin']
      );
      console.log(`- Seeded default admin user: '${adminUsername}' with password '${adminPasswordPlain}'`);
    } else {
      console.log("- Admin user already exists. Skipping seeding.");
    }

    // Seeding Document Types
    console.log("Seeding Document Types...");
    for (const type of documentTypes) {
      await client.query(`
        INSERT INTO document_types (code, name, clause_number)
        VALUES ($1, $2, $3)
        ON CONFLICT (code) DO UPDATE 
        SET name = EXCLUDED.name, clause_number = EXCLUDED.clause_number
      `, [type.code, type.name, type.clause_number]);
    }
    console.log("- Seeded document types.");

    // Seeding Location Clauses
    console.log("Seeding Location Clauses...");
    for (const loc of locationClauses) {
      await client.query(`
        INSERT INTO location_clauses (name, clause_number)
        VALUES ($1, $2)
        ON CONFLICT (name) DO UPDATE 
        SET clause_number = EXCLUDED.clause_number
      `, [loc.name, loc.clause_number]);
    }
    console.log("- Seeded location clauses.");

    // Seeding Distribution Sites
    console.log("Seeding Distribution Sites...");
    for (const site of distributionSites) {
      await client.query(`
        INSERT INTO distribution_sites (code, name)
        VALUES ($1, $2)
        ON CONFLICT (code) DO UPDATE 
        SET name = EXCLUDED.name
      `, [site.code, site.name]);
    }
    console.log("- Seeded distribution sites.");

    console.log("\nDatabase setup completed successfully!");

  } catch (err) {
    console.error("Error setting up database tables:", err.stack);
    process.exit(1);
  } finally {
    await client.end();
  }
}

setup();
