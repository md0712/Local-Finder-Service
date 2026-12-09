const Notification = require('../models/Notification');
const { getIO } = require('../config/socket');

const createNotification = async ({ userId, title, message, type = 'info', link = '' }) => {
  const notif = await Notification.create({
    user: userId,
    title,
    message,
    type,
    link,
  });

  const io = getIO();
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', notif);
  }

  return notif;
};

module.exports = { createNotification };
