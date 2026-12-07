const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Provider = require('../src/models/Provider');
const { setupTestDB } = require('./setup');

setupTestDB();

describe('Provider & Geo Search API', () => {
  it('registers a provider and finds nearby approved providers', async () => {
    const regRes = await request(app).post('/api/providers/register').send({
      name: 'Ramesh Electrician',
      email: 'ramesh@example.com',
      phone: '9876500001',
      password: 'password123',
      businessName: 'Ramesh Power Fix',
      experienceYears: 5,
      hourlyRate: 400,
      longitude: 77.5946,
      latitude: 12.9716,
    });

    expect(regRes.statusCode).toBe(201);
    const provider = await Provider.findOne({ user: regRes.body.user._id });
    expect(provider.verificationStatus).toBe('pending');

    // Approve provider directly for geo search test
    provider.verificationStatus = 'approved';
    await provider.save();

    const nearbyRes = await request(app).get(
      '/api/providers/nearby?lat=12.9720&lng=77.5950&radius=10'
    );
    expect(nearbyRes.statusCode).toBe(200);
    expect(nearbyRes.body.providers.length).toBe(1);
    expect(nearbyRes.body.providers[0].distanceKm).toBeDefined();
  });
});
