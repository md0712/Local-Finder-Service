const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAllUsers,
  toggleUserStatus,
  deleteUser,
  getAllProviders,
  verifyProvider,
  getAllBookings,
  getAllReviews,
  moderateReview,
  getReports,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.use(protect, authorizeRoles('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/users', getAllUsers);
router.put('/users/:id/status', toggleUserStatus);
router.delete('/users/:id', deleteUser);
router.get('/providers', getAllProviders);
router.put('/providers/:id/verify', verifyProvider);
router.get('/bookings', getAllBookings);
router.get('/reviews', getAllReviews);
router.put('/reviews/:id/moderate', moderateReview);
router.get('/reports', getReports);

module.exports = router;
