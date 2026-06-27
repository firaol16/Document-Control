const { Client } = require('pg');
require('dotenv').config();

const dbName = process.env.DB_DATABASE || 'yekatit_document_control';
const targetClientConfig = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: dbName,
};

async function updateDbCloud() {
  const client = new Client(targetClientConfig);
  try {
    await client.connect();
    console.log(`Connected to database '${dbName}'. Updating schema for cloud deployment...`);

    await client.query(`
      ALTER TABLE documents 
      ADD COLUMN IF NOT EXISTS file_data BYTEA,
      ADD COLUMN IF NOT EXISTS file_mime_type VARCHAR(100)
    `);
    console.log("- Added BYTEA columns to 'documents' table.");

    await client.query(`
      ALTER TABLE document_revisions 
      ADD COLUMN IF NOT EXISTS file_data BYTEA,
      ADD COLUMN IF NOT EXISTS file_mime_type VARCHAR(100)
    `);
    console.log("- Added BYTEA columns to 'document_revisions' table.");

    console.log("Database update completed successfully!");
  } catch (err) {
    console.error("Error updating database:", err.stack);
    process.exit(1);
  } finally {
    await client.end();
  }
}

updateDbCloud();
