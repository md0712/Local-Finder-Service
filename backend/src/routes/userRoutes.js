const express = require('express');
const router = express.Router();
const {
  getProfile,
  updateProfile,
  deleteAccount,
  getFavorites,
  toggleFavorite,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const { updateProfileValidator } = require('../validators/userValidator');

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', upload.single('avatar'), updateProfileValidator, validateRequest, updateProfile);
router.delete('/account', deleteAccount);
router.get('/favorites', getFavorites);
router.post('/favorites/:providerId', toggleFavorite);

module.exports = router;
