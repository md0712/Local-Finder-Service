const express = require('express');
const router = express.Router();
const {
  createPaymentOrder,
  verifyPayment,
  getPaymentHistory,
  refundPayment,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

router.use(protect);

router.post('/create-order', authorizeRoles('customer'), createPaymentOrder);
router.post('/verify', authorizeRoles('customer'), verifyPayment);
router.get('/history', getPaymentHistory);
router.post('/:id/refund', authorizeRoles('admin'), refundPayment);

module.exports = router;
