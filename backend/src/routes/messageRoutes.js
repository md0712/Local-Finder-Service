const express = require('express');
const router = express.Router();
const {
  getBookingConversations,
  getMessagesByBooking,
  getConversations,
  getContacts,
  getMessagesWithPeer,
  sendMessage,
} = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.use(protect);
router.get('/bookings', getBookingConversations);
router.get('/booking/:bookingId', getMessagesByBooking);
router.get('/conversations', getConversations);
router.get('/contacts', getContacts);
router.get('/:peerId', getMessagesWithPeer);
router.post(
  '/',
  (req, res, next) => {
    req.uploadFolder = 'chat';
    next();
  },
  upload.single('media'),
  sendMessage
);

module.exports = router;
