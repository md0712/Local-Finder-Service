const PlatformSetting = require('../models/PlatformSetting');
const User = require('../models/User');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Category = require('../models/Category');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { encryptSecret, decryptSecret, maskSecret } = require('../utils/settingsCrypto');
const { getRequestIp, recordAuditLog } = require('../utils/adminAudit');

const ALLOWED_SECTIONS = [
  'general',
  'userProvider',
  'booking',
  'payment',
  'notifications',
  'messaging',
  'security',
  'appearance',
  'system',
  'rolesMatrix',
];

const SUPER_ADMIN_ONLY_SECTIONS = ['rolesMatrix', 'security', 'payment', 'system'];
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const getOrCreateSettings = async () => {
  let doc = await PlatformSetting.findOne({ key: 'default' });
  if (!doc) {
    doc = await PlatformSetting.create({ key: 'default' });
  }
  return doc;
};

const sanitizeSettings = (doc) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const encrypted = obj.payment?.gatewayKeyEncrypted || '';
  if (obj.payment) {
    delete obj.payment.gatewayKeyEncrypted;
    obj.payment.hasGatewayKey = Boolean(encrypted);
    obj.payment.gatewayKeyMasked = encrypted ? maskSecret(decryptSecret(encrypted)) : '';
  }
  return obj;
};

const getSettings = asyncHandler(async (req, res) => {
  const [
    doc,
    usersCount,
    providersCount,
    servicesCount,
    categoriesCount,
    bookingsCount,
    paymentsCount,
    reviewsCount,
    auditLogsCount,
    recentLogs,
  ] = await Promise.all([
    getOrCreateSettings(),
    User.countDocuments({ isDeleted: { $ne: true } }),
    Provider.countDocuments(),
    Service.countDocuments(),
    Category.countDocuments(),
    Booking.countDocuments(),
    Payment.countDocuments(),
    Review.countDocuments(),
    AuditLog.countDocuments(),
    AuditLog.find()
      .populate('admin', 'name email adminCode adminRole')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    settings: sanitizeSettings(doc),
    storageStats: {
      users: usersCount,
      providers: providersCount,
      services: servicesCount,
      categories: categoriesCount,
      bookings: bookingsCount,
      payments: paymentsCount,
      reviews: reviewsCount,
      auditLogs: auditLogsCount,
    },
    recentLogs,
  });
});

const updateSettingsSection = asyncHandler(async (req, res) => {
  const { section } = req.params;
  if (!ALLOWED_SECTIONS.includes(section)) {
    throw new ApiError(400, `Invalid settings section: ${section}`);
  }

  if (
    SUPER_ADMIN_ONLY_SECTIONS.includes(section) &&
    req.user.adminRole !== 'super_admin'
  ) {
    throw new ApiError(403, `Only Super Admin can modify ${section} settings`);
  }

  const doc = await getOrCreateSettings();
  const payload = { ...(req.body || {}) };

  if (section === 'payment') {
    if (payload.platformCommissionPercent !== undefined) {
      const pct = Number(payload.platformCommissionPercent);
      if (Number.isNaN(pct) || pct < 0 || pct > 50) {
        throw new ApiError(400, 'Platform commission must be between 0% and 50%');
      }
    }
    if (payload.gatewayKey && String(payload.gatewayKey).trim()) {
      doc.payment.gatewayKeyEncrypted = encryptSecret(String(payload.gatewayKey).trim());
    }
    delete payload.gatewayKey;
    delete payload.gatewayKeyEncrypted;
    delete payload.hasGatewayKey;
    delete payload.gatewayKeyMasked;
  }

  if (section === 'messaging') {
    payload.adminAutoReceiveBookingChat = false;
  }

  if (section === 'security') {
    if (payload.minPasswordLength !== undefined) {
      const len = Number(payload.minPasswordLength);
      if (Number.isNaN(len) || len < 6 || len > 32) {
        throw new ApiError(400, 'Minimum password length must be between 6 and 32');
      }
    }
  }

  const currentSection = doc[section]?.toObject ? doc[section].toObject() : doc[section] || {};
  doc[section] = {
    ...currentSection,
    ...payload,
  };
  doc.markModified(section);
  await doc.save();

  await recordAuditLog({
    adminId: req.user._id,
    action: 'SETTINGS_UPDATED',
    targetUser: req.user._id,
    affectedEntityId: `settings:${section}`,
    ipAddress: getRequestIp(req),
    result: 'success',
    details: `Updated ${section} settings`,
    metadata: { section },
  });

  res.status(200).json({
    success: true,
    message: `${section} settings saved`,
    settings: sanitizeSettings(doc),
  });
});

const updateAdminProfile = asyncHandler(async (req, res) => {
  const admin = await User.findById(req.user._id).select('+password');
  if (!admin || admin.isDeleted) throw new ApiError(404, 'Admin account not found');

  const { name, email, phone, avatar, currentPassword, newPassword } = req.body;

  if (name !== undefined && String(name).trim()) admin.name = String(name).trim();
  if (phone !== undefined) admin.phone = String(phone).trim();
  if (avatar !== undefined) admin.avatar = String(avatar).trim();

  if (email !== undefined && String(email).toLowerCase().trim() !== admin.email) {
    const normalizedEmail = String(email).toLowerCase().trim();
    const exists = await User.findOne({ email: normalizedEmail, _id: { $ne: admin._id } });
    if (exists) throw new ApiError(409, 'Email is already in use');
    admin.email = normalizedEmail;
  }

  if (newPassword) {
    if (!currentPassword) {
      throw new ApiError(400, 'Current password is required to set a new password');
    }
    const isMatch = await admin.comparePassword(currentPassword);
    if (!isMatch) throw new ApiError(401, 'Current password is incorrect');
    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      throw new ApiError(
        400,
        'New password must be 8+ characters with uppercase, lowercase, number, and symbol'
      );
    }
    admin.password = newPassword;
  }

  await admin.save();

  await recordAuditLog({
    adminId: admin._id,
    action: 'ADMIN_PROFILE_UPDATED',
    targetUser: admin._id,
    affectedEntityId: admin.adminCode || String(admin._id),
    ipAddress: getRequestIp(req),
    result: 'success',
    details: 'Admin updated own profile settings',
  });

  const clean = admin.toObject();
  delete clean.password;
  res.status(200).json({
    success: true,
    message: 'Admin profile updated successfully',
    user: clean,
  });
});

const createBackup = asyncHandler(async (req, res) => {
  const doc = await getOrCreateSettings();
  const [categories, users, providers, services, bookings, payments, reviews] = await Promise.all([
    Category.find().lean(),
    User.find({ isDeleted: { $ne: true } }).select('-password -resetPasswordToken').lean(),
    Provider.find().lean(),
    Service.find().lean(),
    Booking.find().lean(),
    Payment.find().lean(),
    Review.find().lean(),
  ]);

  doc.system.lastBackupAt = new Date();
  await doc.save();

  await recordAuditLog({
    adminId: req.user._id,
    action: 'SYSTEM_BACKUP_CREATED',
    affectedEntityId: 'system:backup',
    ipAddress: getRequestIp(req),
    result: 'success',
    details: `Exported database backup (${users.length} users, ${bookings.length} bookings)`,
  });

  res.status(200).json({
    success: true,
    backup: {
      exportedAt: doc.system.lastBackupAt,
      settings: sanitizeSettings(doc),
      categories,
      counts: {
        users: users.length,
        providers: providers.length,
        services: services.length,
        bookings: bookings.length,
        payments: payments.length,
        reviews: reviews.length,
      },
    },
    lastBackupAt: doc.system.lastBackupAt,
  });
});

const restoreBackup = asyncHandler(async (req, res) => {
  const { backup } = req.body || {};
  if (!backup || !backup.settings) {
    throw new ApiError(400, 'Invalid backup payload');
  }

  const doc = await getOrCreateSettings();
  const restorableSections = [
    'general',
    'userProvider',
    'booking',
    'notifications',
    'messaging',
    'appearance',
    'rolesMatrix',
  ];
  for (const sec of restorableSections) {
    if (backup.settings[sec]) {
      doc[sec] = {
        ...(doc[sec]?.toObject ? doc[sec].toObject() : doc[sec]),
        ...backup.settings[sec],
      };
      doc.markModified(sec);
    }
  }
  await doc.save();

  await recordAuditLog({
    adminId: req.user._id,
    action: 'SYSTEM_BACKUP_RESTORED',
    affectedEntityId: 'system:restore',
    ipAddress: getRequestIp(req),
    result: 'success',
    details: 'Restored platform settings from backup snapshot',
  });

  res.status(200).json({
    success: true,
    message: 'Settings restored from backup',
    settings: sanitizeSettings(doc),
  });
});

const getPublicSettings = asyncHandler(async (req, res) => {
  const doc = await getOrCreateSettings();
  res.status(200).json({
    success: true,
    settings: {
      general: doc.general,
      appearance: doc.appearance,
      maintenanceMode: Boolean(doc.system?.maintenanceMode),
      maintenanceMessage: doc.system?.maintenanceMessage || '',
    },
  });
});

module.exports = {
  getSettings,
  updateSettingsSection,
  updateAdminProfile,
  createBackup,
  restoreBackup,
  getPublicSettings,
};
