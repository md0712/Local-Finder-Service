const Message = require('../models/Message');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getIO } = require('../config/socket');
const { createNotification } = require('../services/notificationService');
const { uploadFile } = require('../services/cloudinaryService');

const getConversationId = (userA, userB) => [userA.toString(), userB.toString()].sort().join('_');

// GET /api/messages/conversations
const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const messages = await Message.find({
    $or: [{ sender: userId }, { recipient: userId }],
  })
    .populate('sender', 'name avatar role')
    .populate('recipient', 'name avatar role')
    .sort({ createdAt: -1 });

  const convMap = new Map();
  for (const msg of messages) {
    if (!convMap.has(msg.conversationId)) {
      const peer = msg.sender._id.toString() === userId.toString() ? msg.recipient : msg.sender;
      convMap.set(msg.conversationId, {
        conversationId: msg.conversationId,
        peer,
        lastMessage: msg,
        unreadCount: 0,
      });
    }
    if (msg.recipient._id.toString() === userId.toString() && !msg.isRead) {
      convMap.get(msg.conversationId).unreadCount += 1;
    }
  }

  res.status(200).json({
    success: true,
    conversations: Array.from(convMap.values()),
  });
});

// GET /api/messages/:peerId
const getMessagesWithPeer = asyncHandler(async (req, res) => {
  const peer = await User.findById(req.params.peerId).select('name avatar role');
  if (!peer) throw new ApiError(404, 'User not found');

  const conversationId = getConversationId(req.user._id, peer._id);

  await Message.updateMany(
    { conversationId, recipient: req.user._id, isRead: false },
    { isRead: true }
  );

  const messages = await Message.find({ conversationId })
    .populate('sender', 'name avatar role')
    .sort({ createdAt: 1 });

  res.status(200).json({ success: true, peer, messages });
});

// POST /api/messages
const sendMessage = asyncHandler(async (req, res) => {
  const { recipientId, content, bookingId, messageType: requestedType } = req.body;
  if (!recipientId || (!content?.trim() && !req.file)) {
    throw new ApiError(400, 'Recipient and message content or media are required');
  }

  const recipient = await User.findById(recipientId);
  if (!recipient) throw new ApiError(404, 'Recipient not found');

  const conversationId = getConversationId(req.user._id, recipientId);

  let mediaUrl = '';
  let messageType = 'text';

  if (req.file) {
    const uploaded = await uploadFile(req.file, 'lsf/chat');
    if (uploaded) {
      mediaUrl = uploaded.url;
      messageType =
        requestedType === 'voice' || req.file.mimetype?.startsWith('audio/')
          ? 'voice'
          : 'image';
    }
  }

  const cleanContent = content?.trim() || '';
  const message = await Message.create({
    conversationId,
    sender: req.user._id,
    recipient: recipientId,
    booking: bookingId || undefined,
    messageType,
    mediaUrl,
    content: cleanContent,
  });

  const populated = await message.populate('sender', 'name avatar role');

  const io = getIO();
  if (io) {
    io.to(`chat:${conversationId}`).emit('chat:message', populated);
    io.to(`user:${recipientId}`).emit('chat:message', populated);
  }

  const previewText =
    cleanContent ||
    (messageType === 'voice' ? 'Sent a voice message' : 'Sent an image');

  await createNotification({
    recipient: recipientId,
    type: 'message_new',
    title: 'New Message',
    message: `${req.user.name}: ${previewText.slice(0, 60)}`,
    relatedId: message._id,
    link: '/chat',
  });

  res.status(201).json({ success: true, message: populated });
});

const getContacts = asyncHandler(async (req, res) => {
  let filter = { isActive: true, _id: { $ne: req.user._id } };

  if (req.user.role === 'admin') {
    filter.role = { $in: ['customer', 'provider'] };
  } else {
    filter.role = 'admin';
  }

  const contacts = await User.find(filter)
    .select('name email avatar role')
    .sort({ role: 1, name: 1 })
    .limit(50);

  res.status(200).json({ success: true, contacts });
});

module.exports = {
  getConversations,
  getMessagesWithPeer,
  sendMessage,
  getContacts,
};
