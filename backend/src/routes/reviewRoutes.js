const express = require('express');
const router = express.Router();
const {
  createReview,
  getProviderReviews,
  getMyProviderReviews,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const { createReviewValidator } = require('../validators/reviewValidator');

router.get('/provider/:providerId', getProviderReviews);
router.get('/my-reviews', protect, authorizeRoles('provider'), getMyProviderReviews);
router.post('/', protect, authorizeRoles('customer'), createReviewValidator, validateRequest, createReview);

module.exports = router;
