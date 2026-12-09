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
const { authorize } = require('../middleware/roleMiddleware');

router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.delete('/account', deleteAccount);
router.get('/favorites', authorize('customer'), getFavorites);
router.post('/favorites/:providerId', authorize('customer'), toggleFavorite);

module.exports = router;
