const request = require('supertest');
const app = require('../server');
const { pool } = require('../db');
const jwt = require('jsonwebtoken');

jest.mock('../db', () => ({
  pool: {
    query: jest.fn(),
    connect: jest.fn(),
  },
}));

describe('Documents Endpoints', () => {
  let token;

  beforeAll(() => {
    // Generate a valid token for testing
    const JWT_SECRET = process.env.JWT_SECRET || 'yekatit12_hospital_med_college_jwt_secret_key_2026';
    token = jwt.sign({ id: 1, username: 'testuser', role: 'Admin' }, JWT_SECRET, { expiresIn: '1h' });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 401 if no token is provided', async () => {
    const res = await request(app).get('/api/documents');
    expect(res.statusCode).toEqual(401);
    expect(res.body).toHaveProperty('error', 'Access token required');
  });

  it('should get a list of documents', async () => {
    const mockDocuments = [
      { id: 1, document_number: 'DOC-001', title: 'Test Document 1', type: 'SOP', department: 'IT', status: 'Active' },
    ];
    pool.query.mockResolvedValue({ rows: mockDocuments });

    const res = await request(app)
      .get('/api/documents')
      .set('Authorization', `Bearer ${token}`);

    expect(res.statusCode).toEqual(200);
    expect(Array.isArray(res.body)).toBeTruthy();
    expect(res.body.length).toEqual(1);
    expect(res.body[0].title).toEqual('Test Document 1');
  });
});
