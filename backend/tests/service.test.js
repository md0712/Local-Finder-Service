const request = require('supertest');
const app = require('../src/app');
const Category = require('../src/models/Category');
const Provider = require('../src/models/Provider');
const { setupTestDB } = require('./setup');

setupTestDB();

describe('Service API', () => {
  it('allows an approved provider to create and list services', async () => {
    const category = await Category.create({ name: 'Plumbers', slug: 'plumbers' });

    const regRes = await request(app).post('/api/providers/register').send({
      name: 'Suresh Plumber',
      email: 'suresh@example.com',
      phone: '9876500002',
      password: 'password123',
      businessName: 'Suresh Plumbing',
    });

    await Provider.findOneAndUpdate(
      { user: regRes.body.user._id },
      { verificationStatus: 'approved' }
    );

    const createRes = await request(app)
      .post('/api/services')
      .set('Authorization', `Bearer ${regRes.body.token}`)
      .send({
        title: 'Pipe Leak Repair',
        description: 'Quick leak repair for kitchen and bathroom pipes.',
        category: category._id.toString(),
        price: 399,
      });

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.service.title).toBe('Pipe Leak Repair');

    const listRes = await request(app).get('/api/services?search=Pipe');
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.services.length).toBe(1);
  });
});
