const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const { seedAll } = require('../src/seed/seedData');

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await seedAll();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Local Service Finder Backend API', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/categories, /api/services, and /api/providers return seeded data', async () => {
    const [catRes, srvRes, provRes] = await Promise.all([
      request(app).get('/api/categories'),
      request(app).get('/api/services?limit=6'),
      request(app).get('/api/providers?limit=12'),
    ]);

    expect(catRes.statusCode).toBe(200);
    expect(catRes.body.categories.length).toBe(15);

    expect(srvRes.statusCode).toBe(200);
    expect(srvRes.body.services.length).toBeGreaterThan(0);

    expect(provRes.statusCode).toBe(200);
    expect(provRes.body.providers.length).toBe(5);
    expect(provRes.body.providers.some((p) => (p.numReviews || 0) === 0)).toBe(true);
    expect(provRes.body.providers.some((p) => (p.completedBookings || 0) > 0)).toBe(true);

    const byJobsRes = await request(app).get('/api/providers?sort=completedBookings');
    expect(byJobsRes.statusCode).toBe(200);
    const jobCounts = byJobsRes.body.providers.map((p) => p.completedBookings || 0);
    expect(jobCounts[0]).toBeGreaterThanOrEqual(jobCounts[1]);
  });

  it('registers a customer, creates a booking, processes dev payment, and submits a review', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Test Customer',
      email: 'newcustomer@example.com',
      phone: '+91 98765 43210',
      password: 'Password@123',
      role: 'customer',
      address: { city: 'Chennai' },
    });
    expect(regRes.statusCode).toBe(201);
    const token = regRes.body.token;
    expect(token).toBeTruthy();

    const srvRes = await request(app).get('/api/services?limit=1');
    const service = srvRes.body.services[0];

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${token}`)
      .send({
        providerId: service.provider._id,
        serviceId: service._id,
        scheduledDate: new Date(Date.now() + 86400000).toISOString(),
        timeSlot: '10:00 AM - 11:00 AM',
        serviceAddress: { city: 'Chennai', street: 'Adyar Main Rd' },
        problemDescription: 'Need quick service',
      });
    expect(bookRes.statusCode).toBe(201);
    const bookingId = bookRes.body.booking._id;

    const orderRes = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${token}`)
      .send({ bookingId });
    expect(orderRes.statusCode).toBe(200);
    expect(orderRes.body.isDevFallback).toBe(true);

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${token}`)
      .send({
        razorpayOrderId: orderRes.body.order.id,
        razorpayPaymentId: 'pay_dev_12345',
        razorpaySignature: 'dev_verified',
      });
    expect(verifyRes.statusCode).toBe(200);
    expect(verifyRes.body.payment.status).toBe('paid');

    const revRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bookingId,
        rating: 5,
        comment: 'Great and punctual service!',
      });
    expect(revRes.statusCode).toBe(201);
    expect(revRes.body.review.rating).toBe(5);
  });

  it('allows direct booking chat between customer and assigned provider and blocks admin/unrelated users', async () => {
    const custLogin = await request(app).post('/api/auth/login').send({
      email: 'customer@demo.com',
      password: 'CustomerPassword123!',
    });
    const provLogin = await request(app).post('/api/auth/login').send({
      email: 'rajesh.electric@demo.com',
      password: 'ProviderPassword123!',
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@localservicefinder.com',
      password: 'AdminPassword123!',
    });

    const srvRes = await request(app).get('/api/services?limit=10');
    const service =
      srvRes.body.services.find(
        (s) => s.provider?.user?._id === provLogin.body.user._id || s.provider?.user === provLogin.body.user._id
      ) || srvRes.body.services[0];

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${custLogin.body.token}`)
      .send({
        providerId: service.provider._id,
        serviceId: service._id,
        scheduledDate: new Date(Date.now() + 86400000).toISOString(),
        timeSlot: '11:00 AM - 12:00 PM',
        serviceAddress: { city: 'Chennai', street: 'Adyar' },
        problemDescription: 'Booking chat test',
      });
    const bookingId = bookRes.body.booking._id;
    expect(bookRes.body.booking.bookingCode).toMatch(/^LSF-/);

    // Customer sends message on booking
    const msg1 = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${custLogin.body.token}`)
      .send({ bookingId, content: 'Hi, please bring a ladder.' });
    expect(msg1.statusCode).toBe(201);

    // Assigned provider lists booking conversations and sees unreadCount = 1
    const provConvs = await request(app)
      .get('/api/messages/bookings')
      .set('Authorization', `Bearer ${provLogin.body.token}`);
    expect(provConvs.statusCode).toBe(200);
    const conv = provConvs.body.conversations.find((c) => c.booking._id === bookingId);
    expect(conv).toBeTruthy();
    expect(conv.unreadCount).toBe(1);

    // Provider reads booking chat and replies
    const provMsgs = await request(app)
      .get(`/api/messages/booking/${bookingId}`)
      .set('Authorization', `Bearer ${provLogin.body.token}`);
    expect(provMsgs.statusCode).toBe(200);
    expect(provMsgs.body.messages.length).toBe(1);

    const msg2 = await request(app)
      .post('/api/messages')
      .set('Authorization', `Bearer ${provLogin.body.token}`)
      .send({ bookingId, content: 'Sure, will arrive at 11 AM.' });
    expect(msg2.statusCode).toBe(201);

    // Admin cannot access normal customer-provider booking chat
    const adminRead = await request(app)
      .get(`/api/messages/booking/${bookingId}`)
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(adminRead.statusCode).toBe(403);

    const adminNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(adminNotifs.body.notifications.some((n) => n.type === 'message')).toBe(false);
  });

  it('enforces admin-only Manage Users with stats, search, edit, status, audit logs, and soft-delete retention', async () => {
    const custLogin = await request(app).post('/api/auth/login').send({
      email: 'customer@demo.com',
      password: 'CustomerPassword123!',
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@localservicefinder.com',
      password: 'AdminPassword123!',
    });

    // Non-admin blocked
    const forbiddenRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${custLogin.body.token}`);
    expect(forbiddenRes.statusCode).toBe(403);

    // Admin lists users with real stats & filters
    const listRes = await request(app)
      .get('/api/admin/users?role=customer&status=active&sort=most_bookings')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.stats.totalUsers).toBeGreaterThanOrEqual(7);
    expect(listRes.body.stats.totalCustomers).toBeGreaterThanOrEqual(1);
    expect(listRes.body.stats.totalProviders).toBe(5);
    const demoCust = listRes.body.users.find((u) => u.email === 'customer@demo.com');
    expect(demoCust).toBeTruthy();
    expect(demoCust.totalBookings).toBeGreaterThanOrEqual(1);

    // Register a disposable user, edit, suspend, restore, and soft-delete
    const tempReg = await request(app).post('/api/auth/register').send({
      name: 'Temp Managed User',
      email: 'tempmanaged@example.com',
      phone: '+91 98111 22333',
      password: 'Password@123',
      role: 'customer',
      address: { city: 'Chennai' },
    });
    expect(tempReg.statusCode).toBe(201);
    const tempUserId = tempReg.body.user._id;

    const editRes = await request(app)
      .put(`/api/admin/users/${tempUserId}`)
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .send({ name: 'Temp Managed Updated', phone: '+91 98111 99999' });
    expect(editRes.statusCode).toBe(200);
    expect(editRes.body.user.name).toBe('Temp Managed Updated');

    const suspendRes = await request(app)
      .put(`/api/admin/users/${tempUserId}/status`)
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .send({ accountStatus: 'suspended', reason: 'Policy check' });
    expect(suspendRes.statusCode).toBe(200);
    expect(suspendRes.body.user.accountStatus).toBe('suspended');
    expect(suspendRes.body.user.isActive).toBe(false);

    const restoreRes = await request(app)
      .put(`/api/admin/users/${tempUserId}/status`)
      .set('Authorization', `Bearer ${adminLogin.body.token}`)
      .send({ accountStatus: 'active' });
    expect(restoreRes.statusCode).toBe(200);
    expect(restoreRes.body.user.accountStatus).toBe('active');

    const detailsRes = await request(app)
      .get(`/api/admin/users/${tempUserId}`)
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(detailsRes.statusCode).toBe(200);
    expect(detailsRes.body.auditLogs.length).toBeGreaterThanOrEqual(3);

    const delRes = await request(app)
      .delete(`/api/admin/users/${tempUserId}`)
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(delRes.statusCode).toBe(200);

    // Deleted user no longer appears in active user list
    const afterDelList = await request(app)
      .get('/api/admin/users?search=tempmanaged@example.com')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(afterDelList.body.users.length).toBe(0);
  });

  it('enforces Super Admin management, RBAC permissions, login monitoring, and immutable audit logs', async () => {
    const superLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@localservicefinder.com',
      password: 'AdminPassword123!',
    });
    expect(superLogin.statusCode).toBe(200);
    const superToken = superLogin.body.token;

    // Weak password rejected
    const weakRes = await request(app)
      .post('/api/admin/admins')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        name: 'Booking Manager',
        email: 'bookingmgr@localservicefinder.com',
        password: 'weak',
        adminRole: 'booking_manager',
      });
    expect(weakRes.statusCode).toBe(400);

    // Super Admin creates Booking Manager
    const createRes = await request(app)
      .post('/api/admin/admins')
      .set('Authorization', `Bearer ${superToken}`)
      .send({
        name: 'Booking Manager',
        email: 'bookingmgr@localservicefinder.com',
        phone: '+91 90000 11111',
        password: 'StrongPassword@123',
        adminRole: 'booking_manager',
        department: 'Bookings',
        isEmailVerified: true,
      });
    expect(createRes.statusCode).toBe(201);
    const mgrId = createRes.body.admin._id;
    expect(createRes.body.admin.adminCode).toMatch(/^ADM-/);

    // Booking Manager logs in
    const mgrLogin = await request(app).post('/api/auth/login').send({
      email: 'bookingmgr@localservicefinder.com',
      password: 'StrongPassword@123',
    });
    expect(mgrLogin.statusCode).toBe(200);
    const mgrToken = mgrLogin.body.token;

    // Booking Manager can access bookings, but blocked from users/providers/admins
    const bookingsRes = await request(app)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${mgrToken}`);
    expect(bookingsRes.statusCode).toBe(200);

    const blockedUsers = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${mgrToken}`);
    expect(blockedUsers.statusCode).toBe(403);

    const blockedAdmins = await request(app)
      .get('/api/admin/admins')
      .set('Authorization', `Bearer ${mgrToken}`);
    expect(blockedAdmins.statusCode).toBe(403);

    // Super Admin inspects Admin Verification & Security Details
    const detailsRes = await request(app)
      .get(`/api/admin/admins/${mgrId}`)
      .set('Authorization', `Bearer ${superToken}`);
    expect(detailsRes.statusCode).toBe(200);
    expect(detailsRes.body.admin.loginHistory.length).toBeGreaterThanOrEqual(1);
    expect(detailsRes.body.admin.activeSessions.length).toBeGreaterThanOrEqual(1);
    expect(detailsRes.body.activityLogs.some((l) => l.action === 'ADMIN_LOGGED_IN')).toBe(true);

    // AuditLog is immutable
    const AuditLog = require('../src/models/AuditLog');
    await expect(
      AuditLog.updateOne({}, { $set: { details: 'tampered' } })
    ).rejects.toThrow(/immutable/i);

    // Super Admin cannot modify own permissions
    const selfPermRes = await request(app)
      .put(`/api/admin/admins/${superLogin.body.user._id}`)
      .set('Authorization', `Bearer ${superToken}`)
      .send({ adminRole: 'admin', permissions: ['manage_bookings'] });
    expect(selfPermRes.statusCode).toBe(403);
  });

  it('persists Admin Settings with encrypted secrets, private chat enforcement, backup, and audit log', async () => {
    const superLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@localservicefinder.com',
      password: 'AdminPassword123!',
    });
    const superToken = superLogin.body.token;

    const getRes = await request(app)
      .get('/api/admin/settings')
      .set('Authorization', `Bearer ${superToken}`);
    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.settings.general.appName).toBe('LocalFinder');
    expect(getRes.body.storageStats.users).toBeGreaterThanOrEqual(7);

    // Update booking toggle
    const bookSetRes = await request(app)
      .put('/api/admin/settings/booking')
      .set('Authorization', `Bearer ${superToken}`)
      .send({ autoConfirmBookings: true, cancellationWindowHours: 12 });
    expect(bookSetRes.statusCode).toBe(200);
    expect(bookSetRes.body.settings.booking.autoConfirmBookings).toBe(true);
    expect(bookSetRes.body.settings.booking.cancellationWindowHours).toBe(12);

    // Encrypt payment secret & never return raw secret
    const paySetRes = await request(app)
      .put('/api/admin/settings/payment')
      .set('Authorization', `Bearer ${superToken}`)
      .send({ gatewayKey: 'rzp_live_secret_9876543210', platformCommissionPercent: 12 });
    expect(paySetRes.statusCode).toBe(200);
    expect(paySetRes.body.settings.payment.hasGatewayKey).toBe(true);
    expect(paySetRes.body.settings.payment.gatewayKeyMasked).toContain('3210');
    expect(JSON.stringify(paySetRes.body)).not.toContain('rzp_live_secret_9876543210');

    // Messaging privacy enforced
    const msgSetRes = await request(app)
      .put('/api/admin/settings/messaging')
      .set('Authorization', `Bearer ${superToken}`)
      .send({ adminAutoReceiveBookingChat: true });
    expect(msgSetRes.statusCode).toBe(200);
    expect(msgSetRes.body.settings.messaging.adminAutoReceiveBookingChat).toBe(false);

    // Backup export
    const backupRes = await request(app)
      .post('/api/admin/settings/system/backup')
      .set('Authorization', `Bearer ${superToken}`);
    expect(backupRes.statusCode).toBe(200);
    expect(backupRes.body.backup.counts.users).toBeGreaterThanOrEqual(7);

    // Public settings endpoint
    const pubRes = await request(app).get('/api/settings/public');
    expect(pubRes.statusCode).toBe(200);
    expect(pubRes.body.settings.general.appName).toBe('LocalFinder');
    expect(pubRes.body.settings.payment).toBeUndefined();
  });

  it('handles POST /api/auth/login validation, status codes, CORS preflight, and all roles', async () => {
    // CORS preflight OPTIONS
    const preflightRes = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://local-finder-service-lsf.netlify.app')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization');
    expect([200, 204]).toContain(preflightRes.statusCode);
    expect(preflightRes.headers['access-control-allow-methods']).toContain('POST');

    // Empty email and password -> 400
    const emptyRes = await request(app)
      .post('/api/auth/login')
      .send({ email: '', password: '' });
    expect(emptyRes.statusCode).toBe(400);

    // Wrong password -> 401
    const wrongRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customer@demo.com', password: 'WrongPassword!' });
    expect(wrongRes.statusCode).toBe(401);

    // Valid logins for Customer, Provider, Admin -> 200
    for (const creds of [
      { email: 'customer@demo.com', password: 'CustomerPassword123!', role: 'customer' },
      { email: 'rajesh.electric@demo.com', password: 'ProviderPassword123!', role: 'provider' },
      { email: 'admin@localservicefinder.com', password: 'AdminPassword123!', role: 'admin' },
    ]) {
      const okRes = await request(app).post('/api/auth/login').send({
        email: creds.email,
        password: creds.password,
      });
      expect(okRes.statusCode).toBe(200);
      expect(okRes.body.token).toBeTruthy();
      expect(okRes.body.user.role).toBe(creds.role);
    }

    // Inactive and Suspended accounts -> 403
    const User = require('../src/models/User');
    await User.create({
      name: 'Inactive Tester',
      email: 'inactive@example.com',
      password: 'Password@123',
      role: 'customer',
      accountStatus: 'inactive',
    });
    const inactiveRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'inactive@example.com', password: 'Password@123' });
    expect(inactiveRes.statusCode).toBe(403);

    await User.create({
      name: 'Suspended Tester',
      email: 'suspended@example.com',
      password: 'Password@123',
      role: 'customer',
      accountStatus: 'suspended',
    });
    const suspendedRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'suspended@example.com', password: 'Password@123' });
    expect(suspendedRes.statusCode).toBe(403);
  });
});
