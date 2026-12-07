const Booking = require('../models/Booking');
const ApiError = require('../utils/ApiError');

const ACTIVE_BOOKING_STATUSES = ['Pending', 'Accepted', 'Confirmed', 'In Progress'];

const checkBookingConflict = async ({ providerId, scheduledDate, timeSlot }) => {
  const startOfDay = new Date(scheduledDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(scheduledDate);
  endOfDay.setHours(23, 59, 59, 999);

  const conflict = await Booking.findOne({
    provider: providerId,
    scheduledDate: { $gte: startOfDay, $lte: endOfDay },
    timeSlot,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  });

  if (conflict) {
    throw new ApiError(
      409,
      'This provider already has an active booking for the selected date and time slot.'
    );
  }
};

const VALID_TRANSITIONS = {
  Pending: ['Accepted', 'Rejected', 'Cancelled'],
  Accepted: ['Confirmed', 'In Progress', 'Cancelled'],
  Confirmed: ['In Progress', 'Cancelled'],
  'In Progress': ['Completed', 'Cancelled'],
  Rejected: [],
  Completed: [],
  Cancelled: [],
};

const validateStatusTransition = (currentStatus, nextStatus) => {
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Cannot transition booking status from "${currentStatus}" to "${nextStatus}".`
    );
  }
};

module.exports = {
  checkBookingConflict,
  validateStatusTransition,
};
