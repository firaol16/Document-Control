const { Client } = require('pg');

const connectionString = 'postgresql://neondb_owner:npg_y6HEBqkI8CFL@ep-small-salad-at5sxa5m.c-9.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function seed() {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    console.log("Connected to Neon DB. Seeding default numbering rules...");

    // Document Types
    await client.query("INSERT INTO document_types (code, name, clause_number) VALUES ('POL', 'Policy', 1) ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO document_types (code, name, clause_number) VALUES ('GL', 'Guideline', 2) ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO document_types (code, name, clause_number) VALUES ('SOP', 'Standard Operating Procedure', 3) ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO document_types (code, name, clause_number) VALUES ('MN', 'Manual', 4) ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO document_types (code, name, clause_number) VALUES ('FM', 'Form', 5) ON CONFLICT DO NOTHING");

    // Location Clauses
    await client.query("INSERT INTO location_clauses (name, clause_number) VALUES ('General Hospital', 1) ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO location_clauses (name, clause_number) VALUES ('Medical College', 2) ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO location_clauses (name, clause_number) VALUES ('Outpatient Department', 3) ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO location_clauses (name, clause_number) VALUES ('Inpatient Department', 4) ON CONFLICT DO NOTHING");

    // Distribution Sites
    await client.query("INSERT INTO distribution_sites (code, name) VALUES ('HQ', 'Headquarters') ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO distribution_sites (code, name) VALUES ('ER', 'Emergency Room') ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO distribution_sites (code, name) VALUES ('ICU', 'Intensive Care Unit') ON CONFLICT DO NOTHING");
    await client.query("INSERT INTO distribution_sites (code, name) VALUES ('LAB', 'Laboratory') ON CONFLICT DO NOTHING");

    console.log("Seeding complete! Document numbering system should now function properly.");
  } catch (err) {
    console.error("Error seeding DB:", err);
  } finally {
    await client.end();
  }
}

seed();
