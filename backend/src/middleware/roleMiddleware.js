const ApiError = require('../utils/ApiError');
const { getDefaultPermissionsForRole } = require('../constants/adminRoles');

const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(
      new ApiError(403, `Role (${req.user?.role || 'guest'}) is not allowed to access this resource`)
    );
  }
  return next();
};

const getEffectiveAdminPermissions = (user) => {
  if (!user || user.role !== 'admin') return [];
  if (user.adminRole === 'super_admin') {
    return getDefaultPermissionsForRole('super_admin');
  }
  if (Array.isArray(user.permissions) && user.permissions.length > 0) {
    return user.permissions;
  }
  return getDefaultPermissionsForRole(user.adminRole || 'admin');
};

const requireAdminPermission = (...requiredPermissions) => (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new ApiError(403, 'Admin authorization required'));
  }
  if (req.user.adminRole === 'super_admin') {
    return next();
  }
  const effective = getEffectiveAdminPermissions(req.user);
  const hasPermission = requiredPermissions.some((perm) => effective.includes(perm));
  if (!hasPermission) {
    return next(
      new ApiError(
        403,
        `Insufficient admin permissions. Required: ${requiredPermissions.join(' or ')}`
      )
    );
  }
  return next();
};

const requireSuperAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin' || req.user.adminRole !== 'super_admin') {
    return next(new ApiError(403, 'Only Super Admin can perform this action'));
  }
  return next();
};

module.exports = {
  authorize,
  requireAdminPermission,
  requireSuperAdmin,
  getEffectiveAdminPermissions,
};
