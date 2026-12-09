const AuditLog = require('../models/AuditLog');
const User = require('../models/User');
const { createNotification } = require('../services/notificationService');

const getRequestIp = (req) => {
  if (!req) return '';
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || '';
};

const recordAuditLog = async ({
  adminId,
  action,
  targetUser = null,
  targetProvider = null,
  affectedEntityId = '',
  ipAddress = '',
  result = 'success',
  details = '',
  metadata = {},
}) => {
  if (!adminId) return null;
  return AuditLog.create({
    admin: adminId,
    action,
    targetUser,
    targetProvider,
    affectedEntityId: String(affectedEntityId || targetUser || targetProvider || ''),
    ipAddress,
    result,
    details,
    metadata,
  });
};

const notifySuperAdmins = async ({ title, message, link = '/admin/admins' }) => {
  const superAdmins = await User.find({
    role: 'admin',
    adminRole: 'super_admin',
    isDeleted: { $ne: true },
    isActive: true,
  }).select('_id');

  await Promise.all(
    superAdmins.map((sa) =>
      createNotification({
        userId: sa._id,
        title,
        message,
        type: 'system',
        link,
      }).catch(() => {})
    )
  );
};

module.exports = { getRequestIp, recordAuditLog, notifySuperAdmins };
