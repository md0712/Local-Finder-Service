const Notification = require('../models/Notification');

const cleanupOldNotifications = async (days = 60) => {
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const result = await Notification.deleteMany({
    isRead: true,
    createdAt: { $lt: cutoff },
  });
  return result.deletedCount;
};

module.exports = { cleanupOldNotifications };
