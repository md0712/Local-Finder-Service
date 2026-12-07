const Booking = require('../models/Booking');
const { createNotification } = require('../services/notificationService');

const runBookingReminders = async () => {
  const now = new Date();
  const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const upcoming = await Booking.find({
    scheduledDate: { $gte: now, $lte: in24Hours },
    status: { $in: ['Accepted', 'Confirmed'] },
  }).limit(50);

  for (const booking of upcoming) {
    await createNotification({
      recipient: booking.customer,
      type: 'booking_status',
      title: 'Upcoming Service Reminder',
      message: `Reminder: Your service booking is scheduled for ${booking.timeSlot}.`,
      relatedId: booking._id,
      link: `/bookings/${booking._id}`,
    });
  }

  return upcoming.length;
};

module.exports = { runBookingReminders };
