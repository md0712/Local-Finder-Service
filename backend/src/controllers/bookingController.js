const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { checkBookingConflict, validateStatusTransition } = require('../services/bookingService');
const { createNotification } = require('../services/notificationService');
const { uploadFile } = require('../services/cloudinaryService');
const { sendBookingStatusEmail } = require('../services/emailService');
const { getIO } = require('../config/socket');

// POST /api/bookings
const createBooking = asyncHandler(async (req, res) => {
  const { providerId, serviceId, scheduledDate, timeSlot, serviceAddress, location, problemDescription } =
    req.body;

  const provider = await Provider.findById(providerId).populate('user');
  if (!provider) throw new ApiError(404, 'Provider not found');
  if (provider.verificationStatus !== 'approved') {
    throw new ApiError(400, 'Provider is not verified for bookings yet');
  }

  const service = await Service.findById(serviceId);
  if (!service || service.provider.toString() !== provider._id.toString()) {
    throw new ApiError(404, 'Service not found for this provider');
  }

  await checkBookingConflict({ providerId: provider._id, scheduledDate, timeSlot });

  const referenceImages = [];
  if (req.files?.length) {
    for (const file of req.files) {
      const uploaded = await uploadFile(file, 'lsf/bookings');
      if (uploaded) referenceImages.push(uploaded.url);
    }
  }

  const parsedAddress =
    typeof serviceAddress === 'string' ? JSON.parse(serviceAddress) : serviceAddress;

  const booking = await Booking.create({
    customer: req.user._id,
    provider: provider._id,
    service: service._id,
    scheduledDate: new Date(scheduledDate),
    timeSlot,
    serviceAddress: parsedAddress,
    location: location || req.user.location,
    problemDescription,
    referenceImages,
    totalAmount: service.price,
    status: 'Pending',
    statusHistory: [{ status: 'Pending', note: 'Booking created by customer' }],
  });

  await createNotification({
    recipient: provider.user._id,
    type: 'booking_new',
    title: 'New Booking Request',
    message: `${req.user.name} requested "${service.title}" on ${new Date(
      scheduledDate
    ).toLocaleDateString()} (${timeSlot}).`,
    relatedId: booking._id,
    link: `/provider/bookings`,
  });

  const populated = await Booking.findById(booking._id)
    .populate('customer', 'name email phone avatar')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name email phone avatar' } })
    .populate('service', 'title price durationMinutes');

  res.status(201).json({
    success: true,
    message: 'Booking created successfully',
    booking: populated,
  });
});

// GET /api/bookings/my-bookings
const getMyBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  let query = {};

  if (req.user.role === 'customer') {
    query.customer = req.user._id;
  } else if (req.user.role === 'provider') {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) throw new ApiError(404, 'Provider profile not found');
    query.provider = provider._id;
  }

  if (status && status !== 'All') {
    query.status = status;
  }

  const bookings = await Booking.find(query)
    .populate('customer', 'name email phone avatar')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name email phone avatar' } })
    .populate('service', 'title price priceType durationMinutes')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: bookings.length, bookings });
});

// GET /api/bookings/:id
const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('customer', 'name email phone avatar')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name email phone avatar' } })
    .populate('service', 'title description price priceType durationMinutes');

  if (!booking) throw new ApiError(404, 'Booking not found');

  const isCustomer = booking.customer._id.toString() === req.user._id.toString();
  const isProvider = booking.provider?.user?._id?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isProvider && !isAdmin) {
    throw new ApiError(403, 'Not authorized to view this booking');
  }

  res.status(200).json({ success: true, booking });
});

// PUT /api/bookings/:id/status
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const booking = await Booking.findById(req.params.id)
    .populate('customer', 'name email')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name email' } })
    .populate('service', 'title');

  if (!booking) throw new ApiError(404, 'Booking not found');

  const isProvider = booking.provider?.user?._id?.toString() === req.user._id.toString();
  const isCustomer = booking.customer._id.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isProvider && !isAdmin && !(isCustomer && req.body.customerConfirmedCompletion)) {
    throw new ApiError(403, 'Not authorized to update booking status');
  }

  if (req.body.customerConfirmedCompletion && isCustomer && booking.status === 'Completed') {
    booking.customerConfirmedCompletion = true;
    await booking.save();
    return res.status(200).json({ success: true, message: 'Completion confirmed', booking });
  }

  validateStatusTransition(booking.status, status);

  booking.status = status;
  booking.statusHistory.push({ status, note: note || `Status updated to ${status}` });

  if (status === 'Completed') {
    await Provider.findByIdAndUpdate(booking.provider._id, {
      $inc: { completedBookings: 1 },
    });
  }

  await booking.save();

  const notifType =
    status === 'Accepted'
      ? 'booking_accepted'
      : status === 'Rejected'
      ? 'booking_rejected'
      : status === 'Completed'
      ? 'service_completed'
      : 'booking_status';

  await createNotification({
    recipient: booking.customer._id,
    type: notifType,
    title: `Booking ${status}`,
    message: `Your booking for "${booking.service.title}" is now ${status}.`,
    relatedId: booking._id,
    link: `/bookings/${booking._id}`,
  });

  sendBookingStatusEmail(booking.customer, booking, status).catch(() => {});

  const io = getIO();
  if (io) {
    io.to(`booking:${booking._id}`).emit('booking:updated', booking);
  }

  res.status(200).json({ success: true, message: `Booking status updated to ${status}`, booking });
});

// PUT /api/bookings/:id/cancel
const cancelBooking = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const booking = await Booking.findById(req.params.id)
    .populate('customer', 'name')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
    .populate('service', 'title');

  if (!booking) throw new ApiError(404, 'Booking not found');

  const isCustomer = booking.customer._id.toString() === req.user._id.toString();
  const isProvider = booking.provider?.user?._id?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isProvider && !isAdmin) {
    throw new ApiError(403, 'Not authorized to cancel this booking');
  }

  if (['Completed', 'Cancelled', 'Rejected'].includes(booking.status)) {
    throw new ApiError(400, `Cannot cancel a booking that is already ${booking.status}`);
  }

  booking.status = 'Cancelled';
  booking.cancellationReason = reason || 'Cancelled by user';
  booking.cancelledBy = req.user.role;
  booking.statusHistory.push({ status: 'Cancelled', note: booking.cancellationReason });

  await booking.save();

  const recipientId = isCustomer ? booking.provider.user._id : booking.customer._id;
  await createNotification({
    recipient: recipientId,
    type: 'booking_cancelled',
    title: 'Booking Cancelled',
    message: `Booking for "${booking.service.title}" was cancelled.`,
    relatedId: booking._id,
    link: `/bookings/${booking._id}`,
  });

  res.status(200).json({ success: true, message: 'Booking cancelled successfully', booking });
});

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  updateBookingStatus,
  cancelBooking,
};
