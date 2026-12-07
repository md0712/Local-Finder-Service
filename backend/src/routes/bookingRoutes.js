const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const { createBookingValidator, updateBookingStatusValidator } = require('../validators/bookingValidator');

router.use(protect);

router.post('/', upload.array('referenceImages', 4), createBookingValidator, validateRequest, createBooking);
router.get('/my-bookings', getMyBookings);
router.get('/:id', getBookingById);
router.put('/:id/status', updateBookingStatusValidator, validateRequest, updateBookingStatus);
router.put('/:id/cancel', cancelBooking);

module.exports = router;
