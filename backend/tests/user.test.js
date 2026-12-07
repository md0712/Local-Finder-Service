const request = require('supertest');
const app = require('../src/app');
const { setupTestDB } = require('./setup');

setupTestDB();

describe('User API', () => {
  it('fetches and updates authenticated user profile', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Priya Nair',
      email: 'priya@example.com',
      phone: '9988776655',
      password: 'password123',
    });

    const token = reg.body.token;

    const getRes = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.user.name).toBe('Priya Nair');

    const updateRes = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Priya Menon', phone: '9111222333' });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.user.name).toBe('Priya Menon');
  });
});
