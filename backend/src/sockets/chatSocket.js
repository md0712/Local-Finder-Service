const Message = require('../models/Message');

const getConversationId = (userA, userB) => [userA.toString(), userB.toString()].sort().join('_');

const registerChatSocket = (io, socket) => {
  socket.on('chat:join', ({ peerId }) => {
    if (!peerId || !socket.user?.id) return;
    const conversationId = getConversationId(socket.user.id, peerId);
    socket.join(`chat:${conversationId}`);
  });

  socket.on('chat:send', async ({ recipientId, content, bookingId }) => {
    try {
      if (!recipientId || !content?.trim() || !socket.user?.id) return;
      const conversationId = getConversationId(socket.user.id, recipientId);

      const message = await Message.create({
        conversationId,
        sender: socket.user.id,
        recipient: recipientId,
        booking: bookingId || undefined,
        content: content.trim(),
      });

      const populated = await message.populate('sender', 'name avatar role');

      io.to(`chat:${conversationId}`).emit('chat:message', populated);
      io.to(`user:${recipientId}`).emit('chat:message', populated);

      const { createNotification } = require('../services/notificationService');
      await createNotification({
        recipient: recipientId,
        type: 'message_new',
        title: 'New Message',
        message: `${populated.sender.name}: ${content.trim().slice(0, 60)}`,
        relatedId: message._id,
        link: '/chat',
      });
    } catch (err) {
      socket.emit('chat:error', { message: 'Failed to send message' });
    }
  });
};

module.exports = registerChatSocket;
