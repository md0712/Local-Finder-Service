const Notification = require('../models/Notification');
const { getIO } = require('../config/socket');

const createNotification = async ({ recipient, type, title, message, relatedId, link }) => {
  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    relatedId,
    link,
  });

  const io = getIO();
  if (io) {
    io.to(`user:${recipient.toString()}`).emit('notification:new', notification);
  }

  return notification;
};

module.exports = { createNotification };
