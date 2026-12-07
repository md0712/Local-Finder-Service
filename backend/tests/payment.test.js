const request = require('supertest');
const app = require('../src/app');
const Category = require('../src/models/Category');
const Provider = require('../src/models/Provider');
const Service = require('../src/models/Service');
const { setupTestDB } = require('./setup');

setupTestDB();

describe('Payment API', () => {
  it('creates and verifies a payment order in dev-fallback mode', async () => {
    const category = await Category.create({ name: 'AC Technicians', slug: 'ac-technicians' });

    const provReg = await request(app).post('/api/providers/register').send({
      name: 'AC Pro',
      email: 'acpro@example.com',
      phone: '9876500005',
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
      title: 'AC Servicing',
      description: 'Full AC service',
      price: 599,
    });

    const custReg = await request(app).post('/api/auth/register').send({
      name: 'Customer Sam',
      email: 'sam@example.com',
      phone: '9876500006',
      password: 'password123',
    });

    const bookingRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${custReg.body.token}`)
      .send({
        providerId: provider._id.toString(),
        serviceId: service._id.toString(),
        scheduledDate: '2026-12-22',
        timeSlot: '02:00 PM - 03:00 PM',
        serviceAddress: { street: '99 Park Ave', city: 'Bengaluru' },
        problemDescription: 'Split AC cooling low',
      });

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${custReg.body.token}`)
      .send({ bookingId: bookingRes.body.booking._id });

    expect(orderRes.statusCode).toBe(201);
    expect(orderRes.body.order.id).toBeDefined();

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${custReg.body.token}`)
      .send({
        razorpayOrderId: orderRes.body.order.id,
        razorpayPaymentId: 'pay_test_12345',
        razorpaySignature: 'dev_sig',
      });

    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body.payment.status).toBe('paid');
  });
});
