const mongoose = require('mongoose');

const rolePermSchema = new mongoose.Schema(
  {
    view: { type: Boolean, default: true },
    create: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
    approve: { type: Boolean, default: false },
  },
  { _id: false }
);

const platformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'default' },
    general: {
      appName: { type: String, default: 'LocalFinder' },
      logoUrl: { type: String, default: '' },
      websiteUrl: { type: String, default: 'https://localservicefinder.com' },
      contactEmail: { type: String, default: 'support@localservicefinder.com' },
      contactPhone: { type: String, default: '+91 90000 00001' },
      address: { type: String, default: 'Chennai, Tamil Nadu, India' },
      timezone: { type: String, default: 'Asia/Kolkata' },
      language: { type: String, default: 'en' },
    },
    userProvider: {
      allowCustomerRegistration: { type: Boolean, default: true },
      allowProviderRegistration: { type: Boolean, default: true },
      requireProviderVerification: { type: Boolean, default: true },
      requireDocuments: { type: Boolean, default: true },
      autoApproveProviders: { type: Boolean, default: false },
      allowAccountSuspension: { type: Boolean, default: true },
    },
    booking: {
      autoConfirmBookings: { type: Boolean, default: false },
      autoAssignProvider: { type: Boolean, default: false },
      allowCancellation: { type: Boolean, default: true },
      allowRescheduling: { type: Boolean, default: true },
      cancellationWindowHours: { type: Number, default: 4, min: 0, max: 168 },
      bookingExpirationMinutes: { type: Number, default: 60, min: 5, max: 1440 },
      allowedStatuses: {
        type: [String],
        default: ['Pending', 'Accepted', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'],
      },
    },
    payment: {
      currency: { type: String, default: 'INR' },
      platformCommissionPercent: { type: Number, default: 10, min: 0, max: 50 },
      serviceFeeAmount: { type: Number, default: 29, min: 0 },
      taxPercent: { type: Number, default: 18, min: 0, max: 50 },
      allowRefunds: { type: Boolean, default: true },
      razorpayEnabled: { type: Boolean, default: true },
      codEnabled: { type: Boolean, default: true },
      upiEnabled: { type: Boolean, default: true },
      gatewayKeyEncrypted: { type: String, default: '' },
    },
    notifications: {
      emailEnabled: { type: Boolean, default: true },
      smsEnabled: { type: Boolean, default: false },
      pushEnabled: { type: Boolean, default: true },
      onRegistration: { type: Boolean, default: true },
      onBooking: { type: Boolean, default: true },
      onVerification: { type: Boolean, default: true },
      onPayment: { type: Boolean, default: true },
      onCancellation: { type: Boolean, default: true },
      onMessage: { type: Boolean, default: true },
    },
    messaging: {
      enableDirectChat: { type: Boolean, default: true },
      bookingScopedOnly: { type: Boolean, default: true },
      allowAttachments: { type: Boolean, default: true },
      chatNotifications: { type: Boolean, default: true },
      allowSupportEscalation: { type: Boolean, default: true },
      adminAutoReceiveBookingChat: { type: Boolean, default: false },
    },
    security: {
      minPasswordLength: { type: Number, default: 8, min: 6, max: 32 },
      requireStrongPassword: { type: Boolean, default: true },
      enforceTwoFactorForAdmins: { type: Boolean, default: false },
      sessionTimeoutMinutes: { type: Number, default: 120, min: 15, max: 10080 },
      maxFailedLoginAttempts: { type: Number, default: 5, min: 3, max: 20 },
      suspiciousLoginAlerts: { type: Boolean, default: true },
      enableAuditLogs: { type: Boolean, default: true },
    },
    appearance: {
      logoUrl: { type: String, default: '' },
      faviconUrl: { type: String, default: '' },
      primaryColor: { type: String, default: '#0f766e' },
      accentColor: { type: String, default: '#f59e0b' },
      sidebarStyle: { type: String, enum: ['expanded', 'compact'], default: 'expanded' },
      dashboardLayout: { type: String, enum: ['comfortable', 'compact'], default: 'comfortable' },
      themeMode: { type: String, enum: ['light', 'dark'], default: 'light' },
    },
    system: {
      maintenanceMode: { type: Boolean, default: false },
      maintenanceMessage: {
        type: String,
        default: 'We are performing scheduled maintenance. Please check back shortly.',
      },
      apiRateLimitPerMin: { type: Number, default: 200, min: 20, max: 5000 },
      lastBackupAt: { type: Date, default: null },
      storageProvider: { type: String, default: 'local-cloudinary' },
    },
    rolesMatrix: {
      super_admin: {
        type: rolePermSchema,
        default: () => ({ view: true, create: true, edit: true, delete: true, approve: true }),
      },
      admin: {
        type: rolePermSchema,
        default: () => ({ view: true, create: true, edit: true, delete: false, approve: true }),
      },
      booking_manager: {
        type: rolePermSchema,
        default: () => ({ view: true, create: false, edit: true, delete: false, approve: true }),
      },
      provider_manager: {
        type: rolePermSchema,
        default: () => ({ view: true, create: false, edit: true, delete: false, approve: true }),
      },
      customer_support: {
        type: rolePermSchema,
        default: () => ({ view: true, create: false, edit: true, delete: false, approve: false }),
      },
      finance_manager: {
        type: rolePermSchema,
        default: () => ({ view: true, create: false, edit: true, delete: false, approve: true }),
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PlatformSetting', platformSettingSchema);
