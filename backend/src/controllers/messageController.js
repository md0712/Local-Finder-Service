const Message = require('../models/Message');
const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadFile } = require('../services/cloudinaryService');
const { createNotification } = require('../services/notificationService');
const { getIO } = require('../config/socket');

const authorizeBookingParticipant = async (bookingId, user) => {
  const booking = await Booking.findById(bookingId)
    .populate('customer', 'name avatar role email phone')
    .populate({
      path: 'provider',
      populate: { path: 'user', select: 'name avatar role email phone' },
    })
    .populate('service', 'title price durationMinutes');

  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const isCustomer = String(booking.customer?._id) === String(user._id);
  const isAssignedProvider = String(booking.provider?.user?._id) === String(user._id);

  if (!isCustomer && !isAssignedProvider) {
    throw new ApiError(
      403,
      'Access denied: only the booking customer and assigned provider can access this conversation.'
    );
  }

  const peer = isCustomer ? booking.provider?.user : booking.customer;
  return { booking, peer, isCustomer, isAssignedProvider };
};

// GET /api/messages/bookings - Booking-grouped conversations for Customer & Provider (Admin excluded)
const getBookingConversations = asyncHandler(async (req, res) => {
  if (req.user.role === 'admin') {
    return res.status(200).json({ success: true, conversations: [] });
  }

  const filter = {};
  if (req.user.role === 'customer') {
    filter.customer = req.user._id;
  } else if (req.user.role === 'provider') {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) {
      return res.status(200).json({ success: true, conversations: [] });
    }
    filter.provider = provider._id;
  }

  const bookings = await Booking.find(filter)
    .populate('customer', 'name avatar role')
    .populate({
      path: 'provider',
      select: 'businessName user',
      populate: { path: 'user', select: 'name avatar role' },
    })
    .populate('service', 'title price durationMinutes')
    .sort({ updatedAt: -1 });

  const conversations = await Promise.all(
    bookings.map(async (b) => {
      const [lastMessage, unreadCount] = await Promise.all([
        Message.findOne({ booking: b._id }).sort({ createdAt: -1 }),
        Message.countDocuments({
          booking: b._id,
          recipient: req.user._id,
          isRead: false,
        }),
      ]);

      const peer = req.user.role === 'customer' ? b.provider?.user : b.customer;
      const peerLabel =
        req.user.role === 'customer'
          ? b.provider?.businessName || b.provider?.user?.name || 'Provider'
          : b.customer?.name || 'Customer';

      return {
        conversationId: String(b._id),
        booking: {
          _id: b._id,
          bookingCode: b.bookingCode || `LSF-${String(b._id).slice(-6).toUpperCase()}`,
          status: b.status,
          scheduledDate: b.scheduledDate,
          timeSlot: b.timeSlot,
          service: b.service,
          providerBusinessName: b.provider?.businessName,
        },
        peer: peer ? { ...peer.toObject(), displayName: peerLabel } : { name: peerLabel },
        lastMessage,
        unreadCount,
      };
    })
  );

  // Sort by latest message timestamp or booking update
  conversations.sort((a, b) => {
    const tA = new Date(a.lastMessage?.createdAt || a.booking.scheduledDate || 0).getTime();
    const tB = new Date(b.lastMessage?.createdAt || b.booking.scheduledDate || 0).getTime();
    return tB - tA;
  });

  res.status(200).json({ success: true, conversations });
});

// GET /api/messages/booking/:bookingId
const getMessagesByBooking = asyncHandler(async (req, res) => {
  const { booking, peer } = await authorizeBookingParticipant(
    req.params.bookingId,
    req.user
  );

  await Message.updateMany(
    { booking: booking._id, recipient: req.user._id, isRead: false },
    { isRead: true }
  );

  const messages = await Message.find({ booking: booking._id }).sort({ createdAt: 1 });

  res.status(200).json({
    success: true,
    booking: {
      _id: booking._id,
      bookingCode: booking.bookingCode || `LSF-${String(booking._id).slice(-6).toUpperCase()}`,
      status: booking.status,
      scheduledDate: booking.scheduledDate,
      timeSlot: booking.timeSlot,
      service: booking.service,
      provider: booking.provider,
      customer: booking.customer,
    },
    peer,
    messages,
  });
});

// GET /api/messages/conversations (Support conversations only)
const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const msgs = await Message.find({
    channelType: 'support',
    $or: [{ sender: userId }, { recipient: userId }],
  })
    .populate('sender', 'name avatar role')
    .populate('recipient', 'name avatar role')
    .sort({ createdAt: -1 });

  const seen = new Map();
  for (const m of msgs) {
    const peer = String(m.sender._id) === String(userId) ? m.recipient : m.sender;
    if (peer && !seen.has(String(peer._id))) {
      seen.set(String(peer._id), {
        conversationId: `support-${peer._id}`,
        peer,
        lastMessage: m,
      });
    }
  }

  res.status(200).json({ success: true, conversations: Array.from(seen.values()) });
});

// GET /api/messages/contacts (Support contacts only — never mixes booking providers under Admin Support)
const getContacts = asyncHandler(async (req, res) => {
  if (req.user.role === 'admin') {
    return res.status(200).json({ success: true, contacts: [] });
  }
  const supportAdmins = await User.find({ role: 'admin', isActive: true })
    .select('name avatar role')
    .limit(5);
  res.status(200).json({ success: true, contacts: supportAdmins });
});

// GET /api/messages/:peerId (Support chat by peerId)
const getMessagesWithPeer = asyncHandler(async (req, res) => {
  const { peerId } = req.params;
  const peer = await User.findById(peerId).select('name avatar role');
  if (!peer) throw new ApiError(404, 'User not found');

  if (req.user.role !== 'admin' && peer.role !== 'admin') {
    throw new ApiError(403, 'Direct messaging requires a valid Booking ID.');
  }

  const messages = await Message.find({
    channelType: 'support',
    $or: [
      { sender: req.user._id, recipient: peerId },
      { sender: peerId, recipient: req.user._id },
    ],
  }).sort({ createdAt: 1 });

  await Message.updateMany(
    { channelType: 'support', sender: peerId, recipient: req.user._id, isRead: false },
    { isRead: true }
  );

  res.status(200).json({ success: true, peer, messages });
});

// POST /api/messages
const sendMessage = asyncHandler(async (req, res) => {
  const { bookingId, recipientId, content = '', messageType = 'text' } = req.body;

  let mediaUrl = '';
  if (req.file) {
    const uploaded = await uploadFile(req.file, 'lsf/chat');
    if (uploaded) mediaUrl = uploaded.url;
  }

  if (!content.trim() && !mediaUrl) {
    throw new ApiError(400, 'Message content or media attachment is required');
  }

  if (bookingId) {
    const { booking, peer } = await authorizeBookingParticipant(bookingId, req.user);
    if (!peer?._id) {
      throw new ApiError(400, 'Assigned recipient could not be resolved for this booking');
    }

    const message = await Message.create({
      booking: booking._id,
      channelType: 'booking',
      sender: req.user._id,
      recipient: peer._id,
      messageType,
      content,
      mediaUrl,
    });

    const io = getIO();
    if (io) {
      io.to(`booking:${booking._id}`).to(`user:${peer._id}`).emit('chat:message', message);
    }

    // Notify only the other booking participant (never Admin or Support)
    await createNotification({
      userId: peer._id,
      title: `New message (${booking.bookingCode || 'Booking'})`,
      message: `${req.user.name}: ${content ? content.slice(0, 60) : 'Sent an attachment'}`,
      type: 'message',
      link: `/chat?bookingId=${booking._id}`,
    });

    return res.status(201).json({ success: true, message });
  }

  // Support channel only
  if (!recipientId) throw new ApiError(400, 'bookingId or recipientId is required');
  const recipientUser = await User.findById(recipientId).select('role');
  if (!recipientUser) throw new ApiError(404, 'Recipient not found');

  if (req.user.role !== 'admin' && recipientUser.role !== 'admin') {
    throw new ApiError(403, 'Customer and provider messages must be linked to a booking.');
  }

  const message = await Message.create({
    booking: null,
    channelType: 'support',
    sender: req.user._id,
    recipient: recipientId,
    messageType,
    content,
    mediaUrl,
  });

  const io = getIO();
  if (io) {
    const room = [String(req.user._id), String(recipientId)].sort().join(':');
    io.to(`chat:${room}`).to(`user:${recipientId}`).emit('chat:message', message);
  }

  return res.status(201).json({ success: true, message });
});

module.exports = {
  getBookingConversations,
  getMessagesByBooking,
  getConversations,
  getContacts,
  getMessagesWithPeer,
  sendMessage,
};
