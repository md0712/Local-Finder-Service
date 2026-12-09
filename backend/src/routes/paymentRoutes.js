const express = require('express');
const router = express.Router();
const { createOrder, verifyPayment, getHistory } = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);
router.post('/create-order', authorize('customer'), createOrder);
router.post('/verify', authorize('customer'), verifyPayment);
router.get('/history', getHistory);

module.exports = router;
