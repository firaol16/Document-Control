const { Client } = require('pg');

const connectionString = 'postgresql://neondb_owner:npg_y6HEBqkI8CFL@ep-small-salad-at5sxa5m.c-9.us-east-1.aws.neon.tech/neondb?sslmode=require';

async function seedOriginal() {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    console.log("Connected. Restoring original Yekatit 12 dropdowns...");

    // Clear existing
    await client.query("DELETE FROM document_types");
    await client.query("DELETE FROM location_clauses");
    await client.query("DELETE FROM distribution_sites");

    // Document Types
    const types = [
      ['PO', 'Policies', 1],
      ['TSOP', 'Technical Standard Operating Procedures', 2],
      ['TF', 'Technical Forms', 3],
      ['MF', 'Managerial Forms', 4],
      ['MSOP', 'Managerial Standard Operating Procedures', 5],
      ['PR', 'Protocols', 6],
      ['HN', 'Hospital Manuals', 7],
      ['SM', 'Safety Manuals', 8],
      ['GL', 'Guidelines', 9],
      ['EMS', 'Emergency Medical Services', 10],
      ['OMS', 'Outpatient Medical Services', 11],
      ['IMS', 'Inpatient Medical Services', 12],
      ['MJA', 'Managerial Job Aids', 13],
      ['TJA', 'Technical Job Aids', 14],
      ['MCH', 'Managerial Charts', 15],
      ['TCH', 'Technical Charts', 16],
      ['HQM', 'Hospital Quality Manual', 17],
      ['JD', 'Job Description', 18],
      ['RB', 'Reference Books', 19],
      ['TM', 'Training Modules', 20],
      ['MCL', 'Managerial Checklists', 21],
      ['TCL', 'Technical Checklists', 22],
      ['MSDS', 'Material Safety Data Sheets', 23],
      ['STD', 'Standards', 24],
      ['TKI', 'Test Kit Inserts', 25],
      ['JL', 'Journals', 26]
    ];
    for (let t of types) {
      await client.query("INSERT INTO document_types (code, name, clause_number) VALUES ($1, $2, $3)", t);
    }

    // Location Clauses
    const locations = [
      ['Quality', 1],
      ['Human Resource', 2],
      ['Finance', 3],
      ['Operating Room', 4],
      ['ICU', 5],
      ['Medical Wards', 6],
      ['Surgical Wards', 7],
      ['OBGYN', 8],
      ['Pediatric', 9],
      ['Administrative', 10],
      ['Emergency', 11],
      ['Academic', 12],
      ['Supportive Services', 13],
      ['Pharmacy', 14],
      ['Laboratory', 15]
    ];
    for (let l of locations) {
      await client.query("INSERT INTO location_clauses (name, clause_number) VALUES ($1, $2)", l);
    }

    // Distribution Sites
    const sites = [
      ['ASA', 'All Service Areas'],
      ['MSA', 'Multiple Service Areas'],
      ['OR', 'Operating Room'],
      ['AIP', 'All Inpatient'],
      ['AOP', 'All Outpatient'],
      ['ICU', 'Intensive Care Unit'],
      ['ER', 'Emergency Room'],
      ['PHARM', 'Pharmacy'],
      ['QD', 'Quality Department'],
      ['PSO', 'Patient Safety Office'],
      ['ASS', 'All Surgical Services'],
      ['AMS', 'All Medical Services'],
      ['APS', 'All Pediatric Services'],
      ['SD', 'Surgical Department'],
      ['MD', 'Medical Department'],
      ['PD', 'Pediatric Department'],
      ['OBGYN', 'Obstetrics and Gynecology'],
      ['LAB', 'Laboratory']
    ];
    for (let s of sites) {
      await client.query("INSERT INTO distribution_sites (code, name) VALUES ($1, $2)", s);
    }

    console.log("Successfully restored all original dropdowns!");
  } catch (err) {
    console.error("Error restoring original DB rules:", err);
  } finally {
    await client.end();
  }
}

seedOriginal();
