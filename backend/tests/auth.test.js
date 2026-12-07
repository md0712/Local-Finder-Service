const request = require('supertest');
const app = require('../src/app');
const { setupTestDB } = require('./setup');

setupTestDB();

describe('Auth API', () => {
  const userPayload = {
    name: 'Test Customer',
    email: 'testcustomer@example.com',
    phone: '9876543210',
    password: 'password123',
  };

  it('registers a new customer and returns a JWT token', async () => {
    const res = await request(app).post('/api/auth/register').send(userPayload);
    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(userPayload.email);
    expect(res.body.user.role).toBe('customer');
  });

  it('prevents duplicate email registration', async () => {
    await request(app).post('/api/auth/register').send(userPayload);
    const res = await request(app).post('/api/auth/register').send(userPayload);
    expect(res.statusCode).toBe(409);
  });

  it('logs in an existing user and accesses /api/auth/me', async () => {
    await request(app).post('/api/auth/register').send(userPayload);
    const loginRes = await request(app).post('/api/auth/login').send({
      email: userPayload.email,
      password: userPayload.password,
    });

    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.token).toBeDefined();

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(meRes.statusCode).toBe(200);
    expect(meRes.body.user.email).toBe(userPayload.email);
  });
});
