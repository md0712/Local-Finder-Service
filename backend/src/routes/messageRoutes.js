const express = require('express');
const router = express.Router();
const {
  getConversations,
  getMessagesWithPeer,
  sendMessage,
  getContacts,
} = require('../controllers/messageController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.use(protect);

router.get('/conversations', getConversations);
router.get('/contacts', getContacts);
router.get('/:peerId', getMessagesWithPeer);
router.post('/', upload.single('media'), sendMessage);

module.exports = router;
