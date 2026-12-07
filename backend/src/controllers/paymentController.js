const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Provider = require('../models/Provider');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const paymentService = require('../services/paymentService');
const { createNotification } = require('../services/notificationService');

// POST /api/payments/create-order
const createPaymentOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  if (!bookingId) throw new ApiError(400, 'Booking ID is required');

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  if (booking.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to pay for this booking');
  }

  if (booking.paymentStatus === 'paid') {
    throw new ApiError(400, 'This booking has already been paid');
  }

  const order = await paymentService.createOrder({
    amount: booking.totalAmount,
    currency: 'INR',
    receipt: `rcpt_${booking._id}`,
  });

  const { platformCommission, providerPayout } = paymentService.calculateCommission(
    booking.totalAmount
  );

  const payment = await Payment.create({
    booking: booking._id,
    customer: req.user._id,
    provider: booking.provider,
    amount: booking.totalAmount,
    currency: 'INR',
    platformCommission,
    providerPayout,
    gateway: order.gateway,
    razorpayOrderId: order.id,
    status: 'created',
  });

  res.status(201).json({
    success: true,
    order,
    paymentId: payment._id,
    keyId: process.env.RAZORPAY_KEY_ID || null,
    isDevFallback: order.gateway === 'dev-fallback',
  });
});

// POST /api/payments/verify
const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  const payment = await Payment.findOne({ razorpayOrderId });
  if (!payment) throw new ApiError(404, 'Payment order not found');

  if (payment.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'Not authorized to verify this payment');
  }

  const isValid = paymentService.verifySignature({
    razorpayOrderId,
    razorpayPaymentId: razorpayPaymentId || `pay_dev_${Date.now()}`,
    razorpaySignature: razorpaySignature || 'dev_signature',
    gateway: payment.gateway,
  });

  if (!isValid) {
    payment.status = 'failed';
    await payment.save();
    throw new ApiError(400, 'Payment signature verification failed');
  }

  payment.razorpayPaymentId = razorpayPaymentId || `pay_dev_${Date.now()}`;
  payment.razorpaySignature = razorpaySignature || 'dev_verified';
  payment.status = 'paid';
  await payment.save();

  const booking = await Booking.findById(payment.booking).populate('provider');
  if (booking) {
    booking.paymentStatus = 'paid';
    if (booking.status === 'Accepted') {
      booking.status = 'Confirmed';
      booking.statusHistory.push({ status: 'Confirmed', note: 'Payment verified' });
    }
    await booking.save();

    await Provider.findByIdAndUpdate(booking.provider._id, {
      $inc: { totalEarnings: payment.providerPayout },
    });

    await createNotification({
      recipient: booking.provider.user,
      type: 'payment_success',
      title: 'Payment Received',
      message: `Payment of ₹${payment.amount} received for booking #${booking._id}.`,
      relatedId: payment._id,
      link: '/provider/earnings',
    });
  }

  res.status(200).json({
    success: true,
    message: 'Payment verified successfully',
    payment,
  });
});

// GET /api/payments/history
const getPaymentHistory = asyncHandler(async (req, res) => {
  let query = {};

  if (req.user.role === 'customer') {
    query.customer = req.user._id;
  } else if (req.user.role === 'provider') {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) throw new ApiError(404, 'Provider profile not found');
    query.provider = provider._id;
  }

  const payments = await Payment.find(query)
    .populate({
      path: 'booking',
      populate: { path: 'service', select: 'title' },
    })
    .populate('customer', 'name email')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, payments });
});

// POST /api/payments/:id/refund (admin)
const refundPayment = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) throw new ApiError(404, 'Payment not found');
  if (payment.status !== 'paid') {
    throw new ApiError(400, 'Only paid transactions can be refunded');
  }

  payment.status = 'refunded';
  payment.refundId = `rfnd_${Date.now()}`;
  payment.refundedAt = new Date();
  await payment.save();

  await Booking.findByIdAndUpdate(payment.booking, { paymentStatus: 'refunded' });

  res.status(200).json({ success: true, message: 'Payment marked as refunded', payment });
});

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getPaymentHistory,
  refundPayment,
};
