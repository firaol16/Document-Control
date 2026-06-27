const { pool } = require('./db');
const bcrypt = require('bcryptjs');

async function setupLocal() {
  const client = await pool.connect();

  try {
    console.log("Connected to local database. Updating schema...");

    // 1. Create Users Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'User',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insert default admin
    const adminCheck = await client.query("SELECT * FROM users WHERE username = 'admin'");
    if (adminCheck.rowCount === 0) {
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash('admin123', salt);
      await client.query(
        "INSERT INTO users (username, password, role) VALUES ($1, $2, 'Admin')",
        ['admin', hash]
      );
      console.log("- Default admin user created (admin / admin123)");
    }

    // 2. Create Rules Tables
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_types (
        id SERIAL PRIMARY KEY,
        code VARCHAR(10) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL,
        clause_number INT NOT NULL
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS location_clauses (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        clause_number INT NOT NULL
      )
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS distribution_sites (
        id SERIAL PRIMARY KEY,
        code VARCHAR(10) UNIQUE NOT NULL,
        name VARCHAR(100) NOT NULL
      )
    `);

    // 3. Create Documents Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id SERIAL PRIMARY KEY,
        document_number VARCHAR(100) UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL,
        department VARCHAR(100) NOT NULL,
        version VARCHAR(20) NOT NULL,
        effective_date DATE NOT NULL,
        review_date DATE NOT NULL,
        location_clause VARCHAR(100) NOT NULL,
        distribution_site VARCHAR(50) NOT NULL,
        location_clause_number INT NOT NULL,
        document_type_clause_number INT NOT NULL,
        serial_number INT NOT NULL,
        physical_locations JSONB NOT NULL,
        author VARCHAR(100) NOT NULL,
        approver VARCHAR(100) NOT NULL,
        description TEXT,
        status VARCHAR(50) NOT NULL DEFAULT 'Active',
        file_data BYTEA,
        original_filename VARCHAR(255),
        file_mime_type VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 4. Create Document Revisions Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_revisions (
        id SERIAL PRIMARY KEY,
        document_id INT REFERENCES documents(id) ON DELETE CASCADE,
        version VARCHAR(20) NOT NULL,
        title VARCHAR(255),
        effective_date DATE,
        review_date DATE,
        physical_locations JSONB,
        author VARCHAR(100),
        approver VARCHAR(100),
        description TEXT,
        status VARCHAR(50),
        reason_for_change TEXT,
        changed_by INT REFERENCES users(id),
        file_data BYTEA,
        original_filename VARCHAR(255),
        file_mime_type VARCHAR(100),
        changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 5. Create Document Copies Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS document_copies (
        id SERIAL PRIMARY KEY,
        document_id INT REFERENCES documents(id) ON DELETE CASCADE,
        copy_number VARCHAR(50) NOT NULL,
        holder_name VARCHAR(100) NOT NULL,
        department VARCHAR(100) NOT NULL,
        location VARCHAR(100) NOT NULL,
        issue_date DATE NOT NULL,
        return_date DATE,
        status VARCHAR(50) DEFAULT 'Issued',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 6. Create Settings Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS settings (
        key VARCHAR(50) PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Attempt to add BYTEA columns if tables already existed without them
    try {
      await client.query('ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_data BYTEA');
      await client.query('ALTER TABLE documents ADD COLUMN IF NOT EXISTS original_filename VARCHAR(255)');
      await client.query('ALTER TABLE documents ADD COLUMN IF NOT EXISTS file_mime_type VARCHAR(100)');
      
      await client.query('ALTER TABLE document_revisions ADD COLUMN IF NOT EXISTS file_data BYTEA');
      await client.query('ALTER TABLE document_revisions ADD COLUMN IF NOT EXISTS original_filename VARCHAR(255)');
      await client.query('ALTER TABLE document_revisions ADD COLUMN IF NOT EXISTS file_mime_type VARCHAR(100)');
    } catch(e) {
      console.log('Columns likely exist or could not be altered:', e.message);
    }

    console.log("Local Database schema configured successfully!");

  } catch (err) {
    console.error("Setup error:", err.stack);
  } finally {
    client.release();
    pool.end();
  }
}

setupLocal();
