const express = require('express');
const router = express.Router();
const {
  registerProvider,
  getProviders,
  getNearbyProviders,
  getProviderById,
  updateProviderProfile,
  updateAvailability,
} = require('../controllers/providerController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const { providerRegisterValidator, providerUpdateValidator } = require('../validators/providerValidator');

router.post(
  '/register',
  upload.fields([
    { name: 'avatar', maxCount: 1 },
    { name: 'documents', maxCount: 5 },
  ]),
  providerRegisterValidator,
  validateRequest,
  registerProvider
);

router.get('/nearby', getNearbyProviders);
router.get('/', getProviders);

router.put('/profile', protect, authorizeRoles('provider'), providerUpdateValidator, validateRequest, updateProviderProfile);
router.put('/availability', protect, authorizeRoles('provider'), updateAvailability);

router.get('/:id', getProviderById);

module.exports = router;
