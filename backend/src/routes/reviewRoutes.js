const express = require('express');
const router = express.Router();
const {
  createReview,
  getProviderReviews,
  getMyReviews,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

router.get('/provider/:providerId', getProviderReviews);
router.get('/my-reviews', protect, authorize('provider'), getMyReviews);
router.post('/', protect, authorize('customer'), createReview);

module.exports = router;
