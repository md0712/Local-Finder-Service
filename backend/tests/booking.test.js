const request = require('supertest');
const app = require('../src/app');
const Category = require('../src/models/Category');
const Provider = require('../src/models/Provider');
const Service = require('../src/models/Service');
const { setupTestDB } = require('./setup');

setupTestDB();

describe('Booking API', () => {
  it('creates a booking, prevents conflicting slot, and allows provider status updates', async () => {
    const category = await Category.create({ name: 'Electricians', slug: 'electricians' });

    const provReg = await request(app).post('/api/providers/register').send({
      name: 'Electrician Bob',
      email: 'bob@example.com',
      phone: '9876500003',
      password: 'password123',
    });
    const provider = await Provider.findOneAndUpdate(
      { user: provReg.body.user._id },
      { verificationStatus: 'approved' },
      { new: true }
    );

    const service = await Service.create({
      provider: provider._id,
      category: category._id,
      title: 'Fan Installation',
      description: 'Install ceiling fan',
      price: 299,
    });

    const custReg = await request(app).post('/api/auth/register').send({
      name: 'Customer Alice',
      email: 'alice@example.com',
      phone: '9876500004',
      password: 'password123',
    });

    const bookingPayload = {
      providerId: provider._id.toString(),
      serviceId: service._id.toString(),
      scheduledDate: '2026-12-20',
      timeSlot: '10:00 AM - 11:00 AM',
      serviceAddress: { street: '12 Main St', city: 'Bengaluru' },
      problemDescription: 'Install new ceiling fan in bedroom',
    };

    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${custReg.body.token}`)
      .send(bookingPayload);

    expect(createRes.statusCode).toBe(201);
    expect(createRes.body.booking.status).toBe('Pending');

    // Duplicate conflicting slot should fail with 409
    const conflictRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${custReg.body.token}`)
      .send(bookingPayload);

    expect(conflictRes.statusCode).toBe(409);

    // Provider accepts booking
    const acceptRes = await request(app)
      .put(`/api/bookings/${createRes.body.booking._id}/status`)
      .set('Authorization', `Bearer ${provReg.body.token}`)
      .send({ status: 'Accepted' });

    expect(acceptRes.statusCode).toBe(200);
    expect(acceptRes.body.booking.status).toBe('Accepted');
  });
});
