const request = require('supertest');
const app = require('../server');
const { pool } = require('../db');
const bcrypt = require('bcryptjs');

// Mock the pool query method
jest.mock('../db', () => ({
  pool: {
    query: jest.fn(),
  },
}));

describe('Auth Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return 400 if username or password is not provided', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'testuser' });
    expect(res.statusCode).toEqual(400);
    expect(res.body).toHaveProperty('error', 'Username and password are required');
  });

  it('should return 401 for invalid username', async () => {
    pool.query.mockResolvedValue({ rowCount: 0 }); // No user found

    const res = await request(app).post('/api/auth/login').send({ username: 'invalid', password: 'password' });
    expect(res.statusCode).toEqual(401);
    expect(res.body).toHaveProperty('error', 'Invalid username or password');
  });

  it('should return 401 for invalid password', async () => {
    const hashedPassword = await bcrypt.hash('correctpassword', 10);
    pool.query.mockResolvedValue({ 
      rowCount: 1, 
      rows: [{ id: 1, username: 'testuser', role: 'Admin', password: hashedPassword }] 
    });

    const res = await request(app).post('/api/auth/login').send({ username: 'testuser', password: 'wrongpassword' });
    expect(res.statusCode).toEqual(401);
    expect(res.body).toHaveProperty('error', 'Invalid username or password');
  });

  it('should return 200 and a token for valid credentials', async () => {
    const hashedPassword = await bcrypt.hash('correctpassword', 10);
    pool.query.mockResolvedValue({ 
      rowCount: 1, 
      rows: [{ id: 1, username: 'testuser', role: 'Admin', password: hashedPassword }] 
    });

    const res = await request(app).post('/api/auth/login').send({ username: 'testuser', password: 'correctpassword' });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
    expect(res.body).toHaveProperty('username', 'testuser');
    expect(res.body).toHaveProperty('role', 'Admin');
  });
});
