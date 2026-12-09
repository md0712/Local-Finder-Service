const mongoose = require('mongoose');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  ADMIN_ROLE_PERMISSIONS,
  getDefaultPermissionsForRole,
} = require('../constants/adminRoles');
const { getRequestIp, recordAuditLog, notifySuperAdmins } = require('../utils/adminAudit');

const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const resolveStatus = (user) => user.accountStatus || (user.isActive ? 'active' : 'suspended');

const sanitizeAdmin = (user) => {
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete obj.password;
  delete obj.resetPasswordToken;
  delete obj.resetPasswordExpire;
  obj.accountStatus = resolveStatus(obj);
  obj.adminCode = obj.adminCode || `ADM-${String(obj._id).slice(-6).toUpperCase()}`;
  return obj;
};

const getAdmins = asyncHandler(async (req, res) => {
  const {
    search = '',
    adminRole = 'all',
    department = 'all',
    status = 'all',
    sort = 'newest',
  } = req.query;

  const baseFilter = { role: 'admin', isDeleted: { $ne: true } };
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalAdmins,
    activeAdmins,
    inactiveAdmins,
    suspendedAdmins,
    verifiedAdmins,
    recentLoginActivities,
  ] = await Promise.all([
    User.countDocuments(baseFilter),
    User.countDocuments({
      ...baseFilter,
      $or: [
        { accountStatus: 'active' },
        { accountStatus: { $exists: false }, isActive: true },
      ],
    }),
    User.countDocuments({ ...baseFilter, accountStatus: 'inactive' }),
    User.countDocuments({
      ...baseFilter,
      $or: [
        { accountStatus: 'suspended' },
        { accountStatus: { $exists: false }, isActive: false },
      ],
    }),
    User.countDocuments({
      ...baseFilter,
      isEmailVerified: true,
      isMobileVerified: true,
    }),
    User.countDocuments({
      ...baseFilter,
      lastLoginAt: { $gte: sevenDaysAgo },
    }),
  ]);

  const filter = { ...baseFilter };
  if (adminRole && adminRole !== 'all') filter.adminRole = adminRole;
  if (department && department !== 'all') filter.department = department;
  if (status && status !== 'all') {
    if (status === 'active') {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { accountStatus: 'active' },
            { accountStatus: { $exists: false }, isActive: true },
          ],
        },
      ];
    } else if (status === 'suspended') {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { accountStatus: 'suspended' },
            { accountStatus: { $exists: false }, isActive: false },
          ],
        },
      ];
    } else {
      filter.accountStatus = status;
    }
  }

  const trimmedSearch = String(search || '').trim();
  if (trimmedSearch) {
    const regex = new RegExp(trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const searchOr = [
      { name: regex },
      { email: regex },
      { phone: regex },
      { adminCode: regex },
      { adminUsername: regex },
      { department: regex },
    ];
    if (mongoose.Types.ObjectId.isValid(trimmedSearch)) {
      searchOr.push({ _id: new mongoose.Types.ObjectId(trimmedSearch) });
    }
    filter.$and = [...(filter.$and || []), { $or: searchOr }];
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'oldest') sortOption = { createdAt: 1 };
  if (sort === 'last_login') sortOption = { lastLoginAt: -1, createdAt: -1 };

  const admins = await User.find(filter).sort(sortOption).lean();

  res.status(200).json({
    success: true,
    admins: admins.map(sanitizeAdmin),
    stats: {
      totalAdmins,
      activeAdmins,
      inactiveAdmins,
      suspendedAdmins,
      verifiedAdmins,
      recentLoginActivities,
    },
  });
});

const createAdmin = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone = '',
    password,
    adminUsername = '',
    adminRole = 'admin',
    department = 'Operations',
    permissions,
    address = {},
    isEmailVerified = false,
    isMobileVerified = false,
    twoFactorEnabled = false,
  } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required');
  }
  if (!STRONG_PASSWORD_REGEX.test(password)) {
    throw new ApiError(
      400,
      'Password must be at least 8 characters and include uppercase, lowercase, number, and special character'
    );
  }
  if (!ADMIN_ROLE_PERMISSIONS[adminRole]) {
    throw new ApiError(400, 'Invalid admin role');
  }

  const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const resolvedPermissions =
    Array.isArray(permissions) && permissions.length > 0
      ? permissions
      : getDefaultPermissionsForRole(adminRole);

  const admin = await User.create({
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    phone: String(phone).trim(),
    password,
    role: 'admin',
    adminUsername: String(adminUsername).trim(),
    adminRole,
    department: String(department).trim() || 'Operations',
    permissions: resolvedPermissions,
    address,
    isEmailVerified: Boolean(isEmailVerified),
    isMobileVerified: Boolean(isMobileVerified),
    twoFactorEnabled: Boolean(twoFactorEnabled),
    passwordChangedAt: new Date(),
  });

  await recordAuditLog({
    adminId: req.user._id,
    action: 'ADMIN_CREATED',
    targetUser: admin._id,
    affectedEntityId: admin.adminCode,
    ipAddress: getRequestIp(req),
    result: 'success',
    details: `Created admin ${admin.name} (${adminRole}) in ${admin.department}`,
    metadata: { adminRole, department: admin.department, permissions: resolvedPermissions },
  });

  await notifySuperAdmins({
    title: 'New Admin Account Created',
    message: `${req.user.name} created admin ${admin.name} (${adminRole}).`,
    link: `/admin/admins/${admin._id}`,
  });

  res.status(201).json({
    success: true,
    admin: sanitizeAdmin(admin),
  });
});

const getAdminById = asyncHandler(async (req, res) => {
  const admin = await User.findOne({
    _id: req.params.id,
    role: 'admin',
    isDeleted: { $ne: true },
  }).lean();
  if (!admin) throw new ApiError(404, 'Admin not found');

  const activityLogs = await AuditLog.find({
    $or: [{ admin: admin._id }, { targetUser: admin._id }],
  })
    .populate('admin', 'name email adminCode adminRole')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.status(200).json({
    success: true,
    admin: sanitizeAdmin(admin),
    activityLogs,
  });
});

const updateAdmin = asyncHandler(async (req, res) => {
  const admin = await User.findOne({
    _id: req.params.id,
    role: 'admin',
    isDeleted: { $ne: true },
  });
  if (!admin) throw new ApiError(404, 'Admin not found');

  const isSelf = String(admin._id) === String(req.user._id);
  const {
    name,
    phone,
    address,
    adminUsername,
    adminRole,
    department,
    permissions,
    isEmailVerified,
    isMobileVerified,
    twoFactorEnabled,
  } = req.body;

  const tryingToChangePermissions =
    (adminRole !== undefined && adminRole !== admin.adminRole) ||
    (Array.isArray(permissions) &&
      JSON.stringify([...permissions].sort()) !== JSON.stringify([...(admin.permissions || [])].sort()));

  if (isSelf && tryingToChangePermissions) {
    throw new ApiError(403, 'Administrators cannot modify their own role or permissions');
  }

  if (name !== undefined) admin.name = String(name).trim();
  if (phone !== undefined) admin.phone = String(phone).trim();
  if (adminUsername !== undefined) admin.adminUsername = String(adminUsername).trim();
  if (department !== undefined) admin.department = String(department).trim();
  if (address !== undefined && typeof address === 'object') {
    admin.address = { ...admin.address?.toObject?.(), ...address };
  }
  if (isEmailVerified !== undefined) admin.isEmailVerified = Boolean(isEmailVerified);
  if (isMobileVerified !== undefined) admin.isMobileVerified = Boolean(isMobileVerified);
  if (twoFactorEnabled !== undefined) admin.twoFactorEnabled = Boolean(twoFactorEnabled);

  if (adminRole !== undefined) {
    if (!ADMIN_ROLE_PERMISSIONS[adminRole]) {
      throw new ApiError(400, 'Invalid admin role');
    }
    admin.adminRole = adminRole;
    if (!Array.isArray(permissions)) {
      admin.permissions = getDefaultPermissionsForRole(adminRole);
    }
  }
  if (Array.isArray(permissions)) {
    admin.permissions = permissions;
  }

  await admin.save();

  await recordAuditLog({
    adminId: req.user._id,
    action: tryingToChangePermissions ? 'ADMIN_PERMISSIONS_CHANGED' : 'ADMIN_UPDATED',
    targetUser: admin._id,
    affectedEntityId: admin.adminCode,
    ipAddress: getRequestIp(req),
    result: 'success',
    details: tryingToChangePermissions
      ? `Updated role/permissions for ${admin.name} (${admin.adminRole})`
      : `Updated profile/verification details for ${admin.name}`,
    metadata: { adminRole: admin.adminRole, permissions: admin.permissions },
  });

  if (tryingToChangePermissions) {
    await notifySuperAdmins({
      title: 'Admin Permissions Changed',
      message: `${req.user.name} updated role/permissions for ${admin.name} (${admin.adminRole}).`,
      link: `/admin/admins/${admin._id}`,
    });
  }

  res.status(200).json({
    success: true,
    admin: sanitizeAdmin(admin),
  });
});

const updateAdminStatus = asyncHandler(async (req, res) => {
  const admin = await User.findOne({
    _id: req.params.id,
    role: 'admin',
    isDeleted: { $ne: true },
  });
  if (!admin) throw new ApiError(404, 'Admin not found');

  if (String(admin._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot suspend or deactivate your own Super Admin account');
  }

  const previousStatus = resolveStatus(admin);
  const nextStatus = req.body.accountStatus;
  if (!['active', 'inactive', 'suspended'].includes(nextStatus)) {
    throw new ApiError(400, 'Invalid accountStatus');
  }

  admin.accountStatus = nextStatus;
  admin.isActive = nextStatus === 'active';
  admin.suspendedReason =
    nextStatus === 'suspended' ? String(req.body.reason || 'Suspended by Super Admin') : '';
  await admin.save();

  let action = 'ADMIN_ACTIVATED';
  if (nextStatus === 'suspended') action = 'ADMIN_SUSPENDED';
  else if (nextStatus === 'inactive') action = 'ADMIN_DEACTIVATED';
  else if (previousStatus === 'suspended') action = 'ADMIN_RESTORED';

  await recordAuditLog({
    adminId: req.user._id,
    action,
    targetUser: admin._id,
    affectedEntityId: admin.adminCode,
    ipAddress: getRequestIp(req),
    result: 'success',
    details: `Changed admin status from ${previousStatus} to ${nextStatus}`,
  });

  if (nextStatus === 'suspended' || (previousStatus === 'suspended' && nextStatus === 'active')) {
    await notifySuperAdmins({
      title: nextStatus === 'suspended' ? 'Admin Account Suspended' : 'Admin Account Reactivated',
      message: `${admin.name} (${admin.email}) was ${
        nextStatus === 'suspended' ? 'suspended' : 'reactivated'
      } by ${req.user.name}.`,
      link: `/admin/admins/${admin._id}`,
    });
  }

  res.status(200).json({
    success: true,
    admin: sanitizeAdmin(admin),
  });
});

const deleteAdmin = asyncHandler(async (req, res) => {
  const admin = await User.findOne({
    _id: req.params.id,
    role: 'admin',
    isDeleted: { $ne: true },
  });
  if (!admin) throw new ApiError(404, 'Admin not found');

  if (String(admin._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  admin.isDeleted = true;
  admin.deletedAt = new Date();
  admin.accountStatus = 'inactive';
  admin.isActive = false;
  await admin.save();

  await recordAuditLog({
    adminId: req.user._id,
    action: 'ADMIN_DELETED',
    targetUser: admin._id,
    affectedEntityId: admin.adminCode,
    ipAddress: getRequestIp(req),
    result: 'success',
    details: `Soft-deleted admin ${admin.name} (${admin.email})`,
  });

  res.status(200).json({
    success: true,
    message: 'Admin account deleted safely; activity logs preserved.',
  });
});

const getActivityLogs = asyncHandler(async (req, res) => {
  const { adminId, action, result, limit = 50 } = req.query;
  const filter = {};
  if (adminId) filter.admin = adminId;
  if (action && action !== 'all') filter.action = action;
  if (result && result !== 'all') filter.result = result;

  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));
  const logs = await AuditLog.find(filter)
    .populate('admin', 'name email adminCode adminRole')
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .lean();

  res.status(200).json({
    success: true,
    logs,
  });
});

module.exports = {
  getAdmins,
  createAdmin,
  getAdminById,
  updateAdmin,
  updateAdminStatus,
  deleteAdmin,
  getActivityLogs,
};
