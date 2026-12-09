const ALL_ADMIN_PERMISSIONS = [
  'manage_admins',
  'manage_users',
  'manage_providers',
  'manage_bookings',
  'manage_finance',
  'manage_support',
  'manage_categories',
  'manage_reviews',
  'view_reports',
];

const ADMIN_ROLE_PERMISSIONS = {
  super_admin: [...ALL_ADMIN_PERMISSIONS],
  admin: [
    'manage_users',
    'manage_providers',
    'manage_bookings',
    'manage_support',
    'manage_categories',
    'manage_reviews',
    'view_reports',
  ],
  booking_manager: ['manage_bookings'],
  provider_manager: ['manage_providers'],
  customer_support: ['manage_support', 'manage_users', 'manage_reviews'],
  finance_manager: ['manage_finance', 'view_reports'],
};

const ADMIN_ROLE_LABELS = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  booking_manager: 'Booking Manager',
  provider_manager: 'Provider Manager',
  customer_support: 'Customer Support',
  finance_manager: 'Finance Manager',
};

const getDefaultPermissionsForRole = (adminRole) =>
  ADMIN_ROLE_PERMISSIONS[adminRole] ? [...ADMIN_ROLE_PERMISSIONS[adminRole]] : [...ADMIN_ROLE_PERMISSIONS.admin];

module.exports = {
  ALL_ADMIN_PERMISSIONS,
  ADMIN_ROLE_PERMISSIONS,
  ADMIN_ROLE_LABELS,
  getDefaultPermissionsForRole,
};
