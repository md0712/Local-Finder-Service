const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  deleteUser,
  getProviders,
  verifyProvider,
  getBookings,
  getReviews,
  moderateReview,
  getReports,
} = require('../controllers/adminController');
const {
  getAdmins,
  createAdmin,
  getAdminById,
  updateAdmin,
  updateAdminStatus,
  deleteAdmin,
  getActivityLogs,
} = require('../controllers/adminManagementController');
const {
  getSettings,
  updateSettingsSection,
  updateAdminProfile,
  createBackup,
  restoreBackup,
} = require('../controllers/adminSettingsController');
const { protect } = require('../middleware/authMiddleware');
const {
  authorize,
  requireAdminPermission,
  requireSuperAdmin,
} = require('../middleware/roleMiddleware');

router.use(protect, authorize('admin'));
router.get('/dashboard', getDashboard);

router.get('/users', requireAdminPermission('manage_users', 'manage_support'), getUsers);
router.get('/users/:id', requireAdminPermission('manage_users', 'manage_support'), getUserById);
router.put('/users/:id', requireAdminPermission('manage_users'), updateUser);
router.put('/users/:id/status', requireAdminPermission('manage_users'), updateUserStatus);
router.delete('/users/:id', requireAdminPermission('manage_users'), deleteUser);

router.get('/providers', requireAdminPermission('manage_providers'), getProviders);
router.put('/providers/:id/verify', requireAdminPermission('manage_providers'), verifyProvider);

router.get('/bookings', requireAdminPermission('manage_bookings'), getBookings);

router.get('/reviews', requireAdminPermission('manage_reviews', 'manage_support'), getReviews);
router.put('/reviews/:id/moderate', requireAdminPermission('manage_reviews'), moderateReview);

router.get('/reports', requireAdminPermission('view_reports', 'manage_finance'), getReports);

// Super Admin: Admin Management, Verification & Activity Monitoring
router.get('/admins', requireSuperAdmin, getAdmins);
router.post('/admins', requireSuperAdmin, createAdmin);
router.get('/admins/:id', requireSuperAdmin, getAdminById);
router.put('/admins/:id', requireSuperAdmin, updateAdmin);
router.put('/admins/:id/status', requireSuperAdmin, updateAdminStatus);
router.delete('/admins/:id', requireSuperAdmin, deleteAdmin);
router.get('/activity-logs', requireSuperAdmin, getActivityLogs);

// Admin Settings
router.get('/settings', getSettings);
router.put('/settings/profile', updateAdminProfile);
router.post('/settings/system/backup', requireSuperAdmin, createBackup);
router.post('/settings/system/restore', requireSuperAdmin, restoreBackup);
router.put('/settings/:section', updateSettingsSection);

module.exports = router;
