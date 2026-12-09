const express = require('express');
const router = express.Router();
const {
  registerProvider,
  getProviders,
  getNearbyProviders,
  getProviderById,
  updateProfile,
  updateAvailability,
} = require('../controllers/providerController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.post(
  '/register',
  (req, res, next) => {
    req.uploadFolder = 'profiles';
    next();
  },
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'documents', maxCount: 5 },
  ]),
  registerProvider
);
router.get('/', getProviders);
router.get('/nearby', getNearbyProviders);
router.put('/profile', protect, authorize('provider'), updateProfile);
router.put('/availability', protect, authorize('provider'), updateAvailability);
router.get('/:id', getProviderById);

module.exports = router;
