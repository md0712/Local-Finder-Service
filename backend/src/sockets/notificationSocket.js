const Notification = require('../models/Notification');

const registerNotificationSocket = (io, socket) => {
  socket.on('notification:read', async ({ notificationId }) => {
    if (!notificationId || !socket.user?.id) return;
    await Notification.findOneAndUpdate(
      { _id: notificationId, recipient: socket.user.id },
      { isRead: true }
    );
  });
};

module.exports = registerNotificationSocket;
