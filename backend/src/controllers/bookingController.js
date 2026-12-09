const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { sendBookingStatusEmail } = require('../services/emailService');

const createBooking = asyncHandler(async (req, res) => {
  const { providerId, serviceId, scheduledDate, timeSlot, serviceAddress, problemDescription } =
    req.body;

  if (!providerId || !serviceId || !scheduledDate || !timeSlot) {
    throw new ApiError(400, 'Provider, service, scheduledDate, and timeSlot are required');
  }

  const [provider, service] = await Promise.all([
    Provider.findById(providerId).populate('user'),
    Service.findById(serviceId),
  ]);
  if (!provider || !service) throw new ApiError(404, 'Provider or service not found');

  const booking = await Booking.create({
    customer: req.user._id,
    provider: provider._id,
    service: service._id,
    scheduledDate,
    timeSlot,
    serviceAddress: serviceAddress || {},
    problemDescription: problemDescription || '',
    totalAmount: service.price,
  });

  if (provider.user?._id) {
    await createNotification({
      userId: provider.user._id,
      title: 'New Booking Request',
      message: `${req.user.name} requested ${service.title} on ${timeSlot}`,
      type: 'booking',
      link: `/bookings/${booking._id}`,
    });
  }

  res.status(201).json({ success: true, booking });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') {
    filter.customer = req.user._id;
  } else if (req.user.role === 'provider') {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) return res.status(200).json({ success: true, bookings: [] });
    filter.provider = provider._id;
  }
  if (req.query.status) filter.status = req.query.status;

  const bookings = await Booking.find(filter)
    .populate('customer', 'name email phone avatar')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name phone avatar' } })
    .populate('service', 'title price durationMinutes')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, bookings });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('customer', 'name email phone avatar')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name phone avatar' } })
    .populate('service', 'title price durationMinutes description');
  if (!booking) throw new ApiError(404, 'Booking not found');
  res.status(200).json({ success: true, booking });
});

const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const booking = await Booking.findById(req.params.id).populate('customer');
  if (!booking) throw new ApiError(404, 'Booking not found');

  booking.status = status;
  await booking.save();

  const completedCount = await Booking.countDocuments({
    provider: booking.provider,
    status: 'Completed',
  });
  await Provider.findByIdAndUpdate(booking.provider, { completedBookings: completedCount });

  if (booking.customer) {
    await createNotification({
      userId: booking.customer._id,
      title: `Booking ${status}`,
      message: `Your booking status was updated to ${status}.`,
      type: 'booking',
      link: `/bookings/${booking._id}`,
    });
    sendBookingStatusEmail(booking.customer, booking, status).catch(() => {});
  }

  res.status(200).json({ success: true, booking });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');

  booking.status = 'Cancelled';
  booking.cancellationReason = req.body.reason || 'Cancelled by user';
  await booking.save();

  res.status(200).json({ success: true, booking });
});

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  updateStatus,
  cancelBooking,
};
