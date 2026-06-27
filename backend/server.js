const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { pool } = require('./db');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'yekatit12_hospital_med_college_jwt_secret_key_2026';

// Middleware
app.use(cors());
app.use(express.json({ limit: '20mb' })); // allow larger payload for base64 logo upload
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Multer setup for memory storage (Cloud safe)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Admin Authorization Middleware
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Administrator access required' });
  }
  next();
};

// ==========================================
// 1. AUTHENTICATION ENDPOINTS
// ==========================================

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const userRes = await pool.query('SELECT * FROM users WHERE username = $1', [username.trim()]);
    if (userRes.rowCount === 0) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const user = userRes.rows[0];
    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    // Sign JWT
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      id: user.id,
      username: user.username,
      role: user.role
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Verify token endpoint
app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({
    id: req.user.id,
    username: req.user.username,
    role: req.user.role
  });
});


// ==========================================
// 2. DASHBOARD STATS ENDPOINT
// ==========================================
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const totalQuery = pool.query('SELECT count(*) FROM documents');
    const activeQuery = pool.query("SELECT count(*) FROM documents WHERE status = 'Active'");
    const reviewQuery = pool.query("SELECT count(*) FROM documents WHERE status = 'Under Review'");
    const obsoleteQuery = pool.query("SELECT count(*) FROM documents WHERE status = 'Obsolete'");

    const [totalRes, activeRes, reviewRes, obsoleteRes] = await Promise.all([
      totalQuery,
      activeQuery,
      reviewQuery,
      obsoleteQuery
    ]);

    res.json({
      total: parseInt(totalRes.rows[0].count),
      active: parseInt(activeRes.rows[0].count),
      underReview: parseInt(reviewRes.rows[0].count),
      obsolete: parseInt(obsoleteRes.rows[0].count)
    });
  } catch (err) {
    console.error('Stats fetch error:', err.message);
    res.status(500).json({ error: 'Server error retrieving dashboard statistics' });
  }
});


// ==========================================
// 3. RULES & METADATA ENDPOINTS
// ==========================================

// Get all numbering rules (for register dropdowns and settings view)
app.get('/api/rules', authenticateToken, async (req, res) => {
  try {
    const typesRes = pool.query('SELECT * FROM document_types ORDER BY name ASC');
    const locationsRes = pool.query('SELECT * FROM location_clauses ORDER BY name ASC');
    const sitesRes = pool.query('SELECT * FROM distribution_sites ORDER BY name ASC');

    const [types, locations, sites] = await Promise.all([typesRes, locationsRes, sitesRes]);

    res.json({
      types: types.rows,
      locations: locations.rows,
      sites: sites.rows
    });
  } catch (err) {
    console.error('Rules fetch error:', err.message);
    res.status(500).json({ error: 'Server error retrieving rules' });
  }
});


// ==========================================
// 4. DOCUMENT NUMBER GENERATOR ENDPOINT
// ==========================================
app.get('/api/documents/next-number', authenticateToken, async (req, res) => {
  const { type, location_clause, distribution_site } = req.query;

  if (!type || !location_clause || !distribution_site) {
    return res.status(400).json({ error: 'Type, Location Clause, and Distribution Site are required' });
  }

  try {
    // 1. Resolve Document Type Clause Number
    const typeRes = await pool.query('SELECT clause_number FROM document_types WHERE code = $1', [type]);
    if (typeRes.rowCount === 0) {
      return res.status(404).json({ error: `Document type code '${type}' not found` });
    }
    const typeClauseNum = typeRes.rows[0].clause_number;

    // 2. Resolve Location Clause Number
    const locRes = await pool.query('SELECT clause_number FROM location_clauses WHERE name = $1', [location_clause]);
    if (locRes.rowCount === 0) {
      return res.status(404).json({ error: `Location clause '${location_clause}' not found` });
    }
    const locClauseNum = locRes.rows[0].clause_number;

    // 3. Query max serial number for this exact combination
    const maxSerialRes = await pool.query(
      `SELECT COALESCE(MAX(serial_number), 0) as max_serial 
       FROM documents 
       WHERE location_clause_number = $1 AND document_type_clause_number = $2`,
      [locClauseNum, typeClauseNum]
    );
    const nextSerialNum = maxSerialRes.rows[0].max_serial + 1;
    const formattedSerial = String(nextSerialNum).padStart(3, '0');

    // 4. Format Document Number: Y12HMC/[Site]/[Type]-[LocClause].[TypeClause].[Serial]
    const documentNumber = `Y12HMC/${distribution_site}/${type}-${locClauseNum}.${typeClauseNum}.${formattedSerial}`;

    res.json({
      documentNumber,
      locationClauseNumber: locClauseNum,
      documentTypeClauseNumber: typeClauseNum,
      serialNumber: nextSerialNum
    });
  } catch (err) {
    console.error('Next number generation error:', err.message);
    res.status(500).json({ error: 'Server error generating next document number' });
  }
});


// ==========================================
// 5. DOCUMENT CRUD & VERSION CONTROL ENDPOINTS
// ==========================================

// Get all documents (with filters and sorting)
app.get('/api/documents', authenticateToken, async (req, res) => {
  const { document_number, title, department, type, status, sortBy, sortOrder } = req.query;

  try {
    let queryText = `
    SELECT id, document_number, title, type, department, version, effective_date, review_date,
           location_clause, distribution_site, location_clause_number, document_type_clause_number,
           serial_number, physical_locations, author, approver, description, status, original_filename,
           file_mime_type, created_at, updated_at,
           CASE WHEN file_data IS NOT NULL THEN true ELSE false END as has_file
    FROM documents WHERE 1=1`;
    const params = [];
    let paramIdx = 1;

    if (document_number) {
      queryText += ` AND document_number ILIKE $${paramIdx++}`;
      params.push(`%${document_number.trim()}%`);
    }
    if (title) {
      queryText += ` AND title ILIKE $${paramIdx++}`;
      params.push(`%${title.trim()}%`);
    }
    if (department) {
      queryText += ` AND department ILIKE $${paramIdx++}`;
      params.push(`%${department.trim()}%`);
    }
    if (type) {
      queryText += ` AND type = $${paramIdx++}`;
      params.push(type);
    }
    if (status) {
      queryText += ` AND status = $${paramIdx++}`;
      params.push(status);
    }

    // Validate and handle sorting fields
    const allowedSortFields = ['effective_date', 'document_number', 'title', 'department', 'status', 'created_at'];
    const activeSortField = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const activeSortOrder = sortOrder === 'ASC' ? 'ASC' : 'DESC';

    queryText += ` ORDER BY ${activeSortField} ${activeSortOrder}`;

    const docsRes = await pool.query(queryText, params);
    res.json(docsRes.rows);
  } catch (err) {
    console.error('Fetch documents error:', err.message);
    res.status(500).json({ error: 'Server error retrieving documents' });
  }
});

// Create new document (with Transaction safety and initial Revision entry)
app.post('/api/documents', authenticateToken, upload.single('file'), async (req, res) => {
  const {
    title,
    type,
    department,
    version,
    effective_date,
    review_date,
    location_clause,
    distribution_site,
    physical_locations,
    author,
    approver,
    description
  } = req.body;

  let fileData = null;
  let originalFilename = null;
  let fileMimeType = null;
  if (req.file) {
    fileData = req.file.buffer;
    originalFilename = req.file.originalname;
    fileMimeType = req.file.mimetype;
  }

  // Validate required fields
  if (!title || !type || !department || !version || !effective_date || !review_date || !location_clause || !distribution_site || !physical_locations || !author || !approver) {
    return res.status(400).json({ error: 'All primary fields (including physical locations array) are required' });
  }

  // Parse physical_locations if it's a string from FormData
  let parsedLocations = physical_locations;
  if (typeof physical_locations === 'string') {
    try {
      parsedLocations = JSON.parse(physical_locations);
    } catch (e) {
      parsedLocations = physical_locations.split(',').map(s => s.trim());
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN'); // Start transaction

    // 1. Resolve Document Type Clause Number
    const typeRes = await client.query('SELECT clause_number FROM document_types WHERE code = $1', [type]);
    if (typeRes.rowCount === 0) {
      throw new Error(`Document type code '${type}' not found`);
    }
    const typeClauseNum = typeRes.rows[0].clause_number;

    // 2. Resolve Location Clause Number
    const locRes = await client.query('SELECT clause_number FROM location_clauses WHERE name = $1', [location_clause]);
    if (locRes.rowCount === 0) {
      throw new Error(`Location clause '${location_clause}' not found`);
    }
    const locClauseNum = locRes.rows[0].clause_number;

    // 3. Query next serial number (locked for concurrent updates using TRANSACTION)
    const maxSerialRes = await client.query(
      `SELECT COALESCE(MAX(serial_number), 0) as max_serial 
       FROM documents 
       WHERE location_clause_number = $1 AND document_type_clause_number = $2`,
      [locClauseNum, typeClauseNum]
    );
    const nextSerialNum = maxSerialRes.rows[0].max_serial + 1;
    const formattedSerial = String(nextSerialNum).padStart(3, '0');

    // 4. Generate unique document number
    const documentNumber = `Y12HMC/${distribution_site}/${type}-${locClauseNum}.${typeClauseNum}.${formattedSerial}`;

    // Verify duplicate document number does not exist
    const dupCheck = await client.query('SELECT 1 FROM documents WHERE document_number = $1', [documentNumber]);
    if (dupCheck.rowCount > 0) {
      throw new Error(`Document number '${documentNumber}' already exists. Please try saving again.`);
    }

    // 5. Insert document
    const insertDocQuery = `
      INSERT INTO documents (
        document_number, title, type, department, version, effective_date, review_date,
        location_clause, distribution_site, location_clause_number, document_type_clause_number,
        serial_number, physical_locations, author, approver, description, status, file_data, original_filename, file_mime_type
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING id, document_number, title, type, department, version, effective_date, review_date, location_clause, distribution_site, location_clause_number, document_type_clause_number, serial_number, physical_locations, author, approver, description, status, original_filename, file_mime_type, created_at, updated_at
    `;
    const docValues = [
      documentNumber, title, type, department, version, effective_date, review_date,
      location_clause, distribution_site, locClauseNum, typeClauseNum,
      nextSerialNum, JSON.stringify(parsedLocations), author, approver, description, 'Active', fileData, originalFilename, fileMimeType
    ];
    
    const docRes = await client.query(insertDocQuery, docValues);
    const createdDoc = docRes.rows[0];

    // 6. Insert initial revision snapshot
    const insertRevQuery = `
      INSERT INTO document_revisions (
        document_id, version, title, effective_date, review_date, physical_locations,
        author, approver, description, status, reason_for_change, changed_by, file_data, original_filename, file_mime_type
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
    `;
    const revValues = [
      createdDoc.id, version, title, effective_date, review_date, JSON.stringify(parsedLocations),
      author, approver, description, 'Active', 'Initial Registration', req.user.id, fileData, originalFilename, fileMimeType
    ];
    await client.query(insertRevQuery, revValues);

    await client.query('COMMIT'); // Commit transaction
    res.status(201).json(createdDoc);
  } catch (err) {
    await client.query('ROLLBACK'); // Rollback on error
    console.error('Create document error:', err.message);
    res.status(500).json({ error: err.message || 'Server error creating document' });
  } finally {
    client.release();
  }
});

// Update an existing document (and save new revision)
app.put('/api/documents/:id', authenticateToken, upload.single('file'), async (req, res) => {
  const docId = req.params.id;
  const {
    title,
    type,
    department,
    version,
    effective_date,
    review_date,
    location_clause,
    distribution_site,
    physical_locations,
    author,
    approver,
    description,
    status,
    reason_for_change
  } = req.body;

  let fileData = null;
  let originalFilename = null;
  let fileMimeType = null;
  if (req.file) {
    fileData = req.file.buffer;
    originalFilename = req.file.originalname;
    fileMimeType = req.file.mimetype;
  }

  // Require reason for change when updating
  if (!reason_for_change || reason_for_change.trim() === '') {
    return res.status(400).json({ error: 'Reason for change is required to save revisions' });
  }

  // Validate fields
  if (!title || !type || !department || !version || !effective_date || !review_date || !location_clause || !distribution_site || !physical_locations || !author || !approver || !status) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Parse physical_locations if it's a string from FormData
  let parsedLocations = physical_locations;
  if (typeof physical_locations === 'string') {
    try {
      parsedLocations = JSON.parse(physical_locations);
    } catch (e) {
      parsedLocations = physical_locations.split(',').map(s => s.trim());
    }
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN'); // Start transaction

    // 1. Fetch current document record to check if numbering fields changed
    const currentRes = await client.query('SELECT * FROM documents WHERE id = $1', [docId]);
    if (currentRes.rowCount === 0) {
      throw new Error(`Document with ID ${docId} not found`);
    }
    const currentDoc = currentRes.rows[0];

    let finalDocNumber = currentDoc.document_number;
    let finalLocClauseNum = currentDoc.location_clause_number;
    let finalTypeClauseNum = currentDoc.document_type_clause_number;
    let finalSerial = currentDoc.serial_number;

    // Check if fields affecting numbering rules changed
    if (
      currentDoc.type !== type ||
      currentDoc.location_clause !== location_clause ||
      currentDoc.distribution_site !== distribution_site
    ) {
      // Regenerate Document Number based on new values
      const typeRes = await client.query('SELECT clause_number FROM document_types WHERE code = $1', [type]);
      if (typeRes.rowCount === 0) throw new Error(`Document type code '${type}' not found`);
      finalTypeClauseNum = typeRes.rows[0].clause_number;

      const locRes = await client.query('SELECT clause_number FROM location_clauses WHERE name = $1', [location_clause]);
      if (locRes.rowCount === 0) throw new Error(`Location clause '${location_clause}' not found`);
      finalLocClauseNum = locRes.rows[0].clause_number;

      const maxSerialRes = await client.query(
        `SELECT COALESCE(MAX(serial_number), 0) as max_serial 
         FROM documents 
         WHERE location_clause_number = $1 AND document_type_clause_number = $2 AND id != $3`,
        [finalLocClauseNum, finalTypeClauseNum, docId]
      );
      finalSerial = maxSerialRes.rows[0].max_serial + 1;
      const formattedSerial = String(finalSerial).padStart(3, '0');
      finalDocNumber = `Y12HMC/${distribution_site}/${type}-${finalLocClauseNum}.${finalTypeClauseNum}.${formattedSerial}`;

      // Enforce duplicate check
      const dupCheck = await client.query('SELECT 1 FROM documents WHERE document_number = $1 AND id != $2', [finalDocNumber, docId]);
      if (dupCheck.rowCount > 0) {
        throw new Error(`Regenerated Document Number '${finalDocNumber}' already exists.`);
      }
    }

    // 2. Update documents table
    let updateDocQuery = `
      UPDATE documents SET
        document_number = $1, title = $2, type = $3, department = $4, version = $5,
        effective_date = $6, review_date = $7, location_clause = $8, distribution_site = $9,
        location_clause_number = $10, document_type_clause_number = $11, serial_number = $12,
        physical_locations = $13, author = $14, approver = $15, description = $16, status = $17
    `;
    const docValues = [
      finalDocNumber, title, type, department, version, effective_date, review_date,
      location_clause, distribution_site, finalLocClauseNum, finalTypeClauseNum,
      finalSerial, JSON.stringify(parsedLocations), author, approver, description, status
    ];

    if (fileData) {
      updateDocQuery += `, file_data = $18, original_filename = $19, file_mime_type = $20 WHERE id = $21 RETURNING id, document_number, title, type, department, version, effective_date, review_date, location_clause, distribution_site, location_clause_number, document_type_clause_number, serial_number, physical_locations, author, approver, description, status, original_filename, file_mime_type, created_at, updated_at`;
      docValues.push(fileData, originalFilename, fileMimeType, docId);
    } else {
      updateDocQuery += ` WHERE id = $18 RETURNING id, document_number, title, type, department, version, effective_date, review_date, location_clause, distribution_site, location_clause_number, document_type_clause_number, serial_number, physical_locations, author, approver, description, status, original_filename, file_mime_type, created_at, updated_at`;
      docValues.push(docId);
    }

    const updateRes = await client.query(updateDocQuery, docValues);
    const updatedDoc = updateRes.rows[0];

    // 3. Insert new revision snapshot
    const insertRevQuery = `
      INSERT INTO document_revisions (
        document_id, version, title, effective_date, review_date, physical_locations,
        author, approver, description, status, reason_for_change, changed_by, file_data, original_filename, file_mime_type
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
    `;
    const revValues = [
      docId, version, title, effective_date, review_date, JSON.stringify(parsedLocations),
      author, approver, description, status, reason_for_change, req.user.id,
      fileData || currentDoc.file_data, originalFilename || currentDoc.original_filename, fileMimeType || currentDoc.file_mime_type
    ];
    await client.query(insertRevQuery, revValues);

    await client.query('COMMIT'); // Commit transaction
    res.json(updatedDoc);
  } catch (err) {
    await client.query('ROLLBACK'); // Rollback transaction
    console.error('Update document error:', err.message);
    res.status(500).json({ error: err.message || 'Server error updating document' });
  } finally {
    client.release();
  }
});

// Get Revisions for a Document
app.get('/api/documents/:id/revisions', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT r.id, r.version, r.title, r.effective_date, r.review_date, r.physical_locations,
             r.author, r.approver, r.description, r.status, r.reason_for_change, r.changed_at,
             u.username as changed_by_username, r.original_filename, r.file_mime_type,
             CASE WHEN r.file_data IS NOT NULL THEN true ELSE false END as has_file
      FROM document_revisions r
      LEFT JOIN users u ON r.changed_by = u.id
      WHERE r.document_id = $1
      ORDER BY r.changed_at DESC
    `, [req.params.id]);
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch revisions error:', err.message);
    res.status(500).json({ error: 'Server error retrieving revisions' });
  }
});

// Download latest document file
app.get('/api/documents/:id/download', async (req, res) => {
  try {
    const result = await pool.query('SELECT file_data, original_filename, file_mime_type FROM documents WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0 || !result.rows[0].file_data) {
      return res.status(404).json({ error: 'File not found' });
    }
    const doc = result.rows[0];
    res.setHeader('Content-Type', doc.file_mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${doc.original_filename || 'download'}"`);
    res.send(doc.file_data);
  } catch (err) {
    console.error('Download error:', err.message);
    res.status(500).json({ error: 'Server error downloading file' });
  }
});

// Download revision document file
app.get('/api/revisions/:id/download', async (req, res) => {
  try {
    const result = await pool.query('SELECT file_data, original_filename, file_mime_type FROM document_revisions WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0 || !result.rows[0].file_data) {
      return res.status(404).json({ error: 'File not found' });
    }
    const rev = result.rows[0];
    res.setHeader('Content-Type', rev.file_mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${rev.original_filename || 'download'}"`);
    res.send(rev.file_data);
  } catch (err) {
    console.error('Download revision error:', err.message);
    res.status(500).json({ error: 'Server error downloading revision file' });
  }
});


// ==========================================
// 6. COPY CONTROL / DISTRIBUTION ENDPOINTS
// ==========================================

// Get all copies for a document
app.get('/api/documents/:id/copies', authenticateToken, async (req, res) => {
  const docId = req.params.id;
  try {
    const copiesRes = await pool.query(
      'SELECT * FROM document_copies WHERE document_id = $1 ORDER BY copy_number ASC',
      [docId]
    );
    res.json(copiesRes.rows);
  } catch (err) {
    console.error('Fetch copies error:', err.message);
    res.status(500).json({ error: 'Server error retrieving copies' });
  }
});

// Issue a new controlled copy
app.post('/api/documents/:id/copies', authenticateToken, async (req, res) => {
  const docId = req.params.id;
  const { copy_number, holder_name, department, location, issue_date } = req.body;

  if (!copy_number || !holder_name || !department || !location || !issue_date) {
    return res.status(400).json({ error: 'All fields are required to issue controlled copy' });
  }

  try {
    // Check duplication of copy number
    const checkDup = await pool.query(
      'SELECT 1 FROM document_copies WHERE document_id = $1 AND copy_number = $2',
      [docId, copy_number]
    );
    if (checkDup.rowCount > 0) {
      return res.status(400).json({ error: `Copy number '${copy_number}' has already been issued for this document` });
    }

    const insertCopyQuery = `
      INSERT INTO document_copies (document_id, copy_number, holder_name, department, location, issue_date)
      VALUES ($1, $2, $3, $4, $5, $6) RETURNING *
    `;
    const copyRes = await pool.query(insertCopyQuery, [
      docId, copy_number, holder_name, department, location, issue_date
    ]);
    res.status(201).json(copyRes.rows[0]);
  } catch (err) {
    console.error('Issue copy error:', err.message);
    res.status(500).json({ error: 'Server error issuing copy' });
  }
});

// Update a copy record (e.g. Return Date)
app.put('/api/copies/:id', authenticateToken, async (req, res) => {
  const copyId = req.params.id;
  const { copy_number, holder_name, department, location, issue_date, return_date } = req.body;

  if (!copy_number || !holder_name || !department || !location || !issue_date) {
    return res.status(400).json({ error: 'All fields (excluding return date) are required' });
  }

  try {
    const updateQuery = `
      UPDATE document_copies SET
        copy_number = $1, holder_name = $2, department = $3, location = $4,
        issue_date = $5, return_date = $6
      WHERE id = $7 RETURNING *
    `;
    const values = [copy_number, holder_name, department, location, issue_date, return_date || null, copyId];
    const updateRes = await pool.query(updateQuery, values);
    
    if (updateRes.rowCount === 0) {
      return res.status(404).json({ error: 'Copy record not found' });
    }
    res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Update copy error:', err.message);
    res.status(500).json({ error: 'Server error updating copy record' });
  }
});

// Delete a copy record
app.delete('/api/copies/:id', authenticateToken, async (req, res) => {
  const copyId = req.params.id;
  try {
    const deleteRes = await pool.query('DELETE FROM document_copies WHERE id = $1 RETURNING *', [copyId]);
    if (deleteRes.rowCount === 0) {
      return res.status(404).json({ error: 'Copy record not found' });
    }
    res.json({ message: 'Copy distribution record deleted successfully' });
  } catch (err) {
    console.error('Delete copy error:', err.message);
    res.status(500).json({ error: 'Server error deleting copy record' });
  }
});


// ==========================================
// 7. REPORTS ENDPOINT
// ==========================================
app.get('/api/reports', authenticateToken, async (req, res) => {
  const { reportType, department, type } = req.query;

  if (!reportType) {
    return res.status(400).json({ error: 'Report type parameter is required' });
  }

  try {
    let queryText = 'SELECT * FROM documents WHERE 1=1';
    const params = [];
    let paramIdx = 1;

    // Filter by Report Type
    if (reportType === 'active') {
      queryText += " AND status = 'Active'";
    } else if (reportType === 'obsolete') {
      queryText += " AND status = 'Obsolete'";
    } else if (reportType === 'due_for_review') {
      queryText += " AND status != 'Obsolete' AND review_date <= CURRENT_DATE";
    } // 'master' list needs no status filter

    // Sub filters
    if (department && department.trim() !== '') {
      queryText += ` AND department ILIKE $${paramIdx++}`;
      params.push(`%${department.trim()}%`);
    }
    if (type && type.trim() !== '') {
      queryText += ` AND type = $${paramIdx++}`;
      params.push(type);
    }

    queryText += ' ORDER BY document_number ASC';

    const reportRes = await pool.query(queryText, params);
    res.json(reportRes.rows);
  } catch (err) {
    console.error('Generate report error:', err.message);
    res.status(500).json({ error: 'Server error generating reports' });
  }
});


// ==========================================
// 8. LOGO / BRANDING SETTINGS ENDPOINTS
// ==========================================

// Get Logo
app.get('/api/settings/logo', async (req, res) => {
  try {
    const logoRes = await pool.query("SELECT value FROM settings WHERE key = 'hospital_logo'");
    if (logoRes.rowCount === 0) {
      return res.json({ logo: null });
    }
    res.json({ logo: logoRes.rows[0].value });
  } catch (err) {
    console.error('Fetch logo error:', err.message);
    res.status(500).json({ error: 'Server error retrieving branding settings' });
  }
});

// Upload/Replace Logo (Admin-only)
app.post('/api/settings/logo', authenticateToken, requireAdmin, async (req, res) => {
  const { logo } = req.body; // base64 representation of logo

  if (!logo) {
    return res.status(400).json({ error: 'Logo content is required' });
  }

  try {
    const saveRes = await pool.query(
      `INSERT INTO settings (key, value, updated_at) 
       VALUES ('hospital_logo', $1, CURRENT_TIMESTAMP)
       ON CONFLICT (key) 
       DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [logo]
    );
    res.json({ success: true, message: 'Logo updated successfully' });
  } catch (err) {
    console.error('Save logo error:', err.message);
    res.status(500).json({ error: 'Server error saving branding logo' });
  }
});


// ==========================================
// 9. SETTINGS RULES MANAGEMENT ENDPOINTS
// ==========================================

// --- Document Types ---
app.post('/api/settings/types', authenticateToken, requireAdmin, async (req, res) => {
  const { code, name, clause_number } = req.body;
  if (!code || !name || !clause_number) {
    return res.status(400).json({ error: 'Code, Name, and Clause Number are required' });
  }
  try {
    const newType = await pool.query(
      'INSERT INTO document_types (code, name, clause_number) VALUES ($1, $2, $3) RETURNING *',
      [code.trim().toUpperCase(), name.trim(), parseInt(clause_number)]
    );
    res.status(201).json(newType.rows[0]);
  } catch (err) {
    console.error('Add document type error:', err.message);
    res.status(500).json({ error: 'Server error adding document type. Ensure code is unique.' });
  }
});

app.put('/api/settings/types/:id', authenticateToken, requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { code, name, clause_number } = req.body;
  try {
    const updateRes = await pool.query(
      'UPDATE document_types SET code = $1, name = $2, clause_number = $3 WHERE id = $4 RETURNING *',
      [code.trim().toUpperCase(), name.trim(), parseInt(clause_number), id]
    );
    if (updateRes.rowCount === 0) return res.status(404).json({ error: 'Document type not found' });
    res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Update document type error:', err.message);
    res.status(500).json({ error: 'Server error updating document type' });
  }
});

app.delete('/api/settings/types/:id', authenticateToken, requireAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    const delRes = await pool.query('DELETE FROM document_types WHERE id = $1 RETURNING *', [id]);
    if (delRes.rowCount === 0) return res.status(404).json({ error: 'Document type not found' });
    res.json({ message: 'Document type deleted successfully' });
  } catch (err) {
    console.error('Delete document type error:', err.message);
    res.status(500).json({ error: 'Cannot delete document type as it is referenced by active documents' });
  }
});

// --- Location Clauses ---
app.post('/api/settings/locations', authenticateToken, requireAdmin, async (req, res) => {
  const { name, clause_number } = req.body;
  if (!name || !clause_number) {
    return res.status(400).json({ error: 'Name and Clause Number are required' });
  }
  try {
    const newLoc = await pool.query(
      'INSERT INTO location_clauses (name, clause_number) VALUES ($1, $2) RETURNING *',
      [name.trim(), parseInt(clause_number)]
    );
    res.status(201).json(newLoc.rows[0]);
  } catch (err) {
    console.error('Add location error:', err.message);
    res.status(500).json({ error: 'Server error adding location clause. Ensure name is unique.' });
  }
});

app.put('/api/settings/locations/:id', authenticateToken, requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { name, clause_number } = req.body;
  try {
    const updateRes = await pool.query(
      'UPDATE location_clauses SET name = $1, clause_number = $2 WHERE id = $3 RETURNING *',
      [name.trim(), parseInt(clause_number), id]
    );
    if (updateRes.rowCount === 0) return res.status(404).json({ error: 'Location clause not found' });
    res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Update location error:', err.message);
    res.status(500).json({ error: 'Server error updating location clause' });
  }
});

app.delete('/api/settings/locations/:id', authenticateToken, requireAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    const delRes = await pool.query('DELETE FROM location_clauses WHERE id = $1 RETURNING *', [id]);
    if (delRes.rowCount === 0) return res.status(404).json({ error: 'Location clause not found' });
    res.json({ message: 'Location clause deleted successfully' });
  } catch (err) {
    console.error('Delete location error:', err.message);
    res.status(500).json({ error: 'Cannot delete location clause as it is referenced by active documents' });
  }
});

// --- Distribution Sites ---
app.post('/api/settings/sites', authenticateToken, requireAdmin, async (req, res) => {
  const { code, name } = req.body;
  if (!code || !name) {
    return res.status(400).json({ error: 'Code and Name are required' });
  }
  try {
    const newSite = await pool.query(
      'INSERT INTO distribution_sites (code, name) VALUES ($1, $2) RETURNING *',
      [code.trim().toUpperCase(), name.trim()]
    );
    res.status(201).json(newSite.rows[0]);
  } catch (err) {
    console.error('Add site error:', err.message);
    res.status(500).json({ error: 'Server error adding distribution site. Ensure code is unique.' });
  }
});

app.put('/api/settings/sites/:id', authenticateToken, requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { code, name } = req.body;
  try {
    const updateRes = await pool.query(
      'UPDATE distribution_sites SET code = $1, name = $2 WHERE id = $3 RETURNING *',
      [code.trim().toUpperCase(), name.trim(), id]
    );
    if (updateRes.rowCount === 0) return res.status(404).json({ error: 'Distribution site not found' });
    res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Update site error:', err.message);
    res.status(500).json({ error: 'Server error updating distribution site' });
  }
});

app.delete('/api/settings/sites/:id', authenticateToken, requireAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    const delRes = await pool.query('DELETE FROM distribution_sites WHERE id = $1 RETURNING *', [id]);
    if (delRes.rowCount === 0) return res.status(404).json({ error: 'Distribution site not found' });
    res.json({ message: 'Distribution site deleted successfully' });
  } catch (err) {
    console.error('Delete site error:', err.message);
    res.status(500).json({ error: 'Cannot delete distribution site as it is referenced by active documents' });
  }
});


// Start server
// --- User Management ---
app.get('/api/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const users = await pool.query('SELECT id, username, role, created_at FROM users ORDER BY username ASC');
    res.json(users.rows);
  } catch (err) {
    console.error('Fetch users error:', err.message);
    res.status(500).json({ error: 'Server error retrieving users' });
  }
});

app.post('/api/users', authenticateToken, requireAdmin, async (req, res) => {
  const { username, password, role } = req.body;
  if (!username || !password || !role) {
    return res.status(400).json({ error: 'Username, password, and role are required' });
  }
  try {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const newUser = await pool.query(
      'INSERT INTO users (username, password, role) VALUES ($1, $2, $3) RETURNING id, username, role, created_at',
      [username.trim(), hashedPassword, role]
    );
    res.status(201).json(newUser.rows[0]);
  } catch (err) {
    console.error('Add user error:', err.message);
    res.status(500).json({ error: 'Server error adding user. Ensure username is unique.' });
  }
});

app.put('/api/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  const id = req.params.id;
  const { username, password, role } = req.body;
  if (!username || !role) {
    return res.status(400).json({ error: 'Username and role are required' });
  }
  try {
    let updateRes;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      updateRes = await pool.query(
        'UPDATE users SET username = $1, password = $2, role = $3 WHERE id = $4 RETURNING id, username, role, created_at',
        [username.trim(), hashedPassword, role, id]
      );
    } else {
      updateRes = await pool.query(
        'UPDATE users SET username = $1, role = $2 WHERE id = $3 RETURNING id, username, role, created_at',
        [username.trim(), role, id]
      );
    }
    if (updateRes.rowCount === 0) return res.status(404).json({ error: 'User not found' });
    res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Update user error:', err.message);
    res.status(500).json({ error: 'Server error updating user' });
  }
});

app.delete('/api/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    // Prevent deleting the only admin
    if (id === req.user.id.toString()) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }
    const delRes = await pool.query('DELETE FROM users WHERE id = $1 RETURNING *', [id]);
    if (delRes.rowCount === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('Delete user error:', err.message);
    res.status(500).json({ error: 'Server error deleting user' });
  }
});


if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
