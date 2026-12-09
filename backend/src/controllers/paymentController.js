const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Provider = require('../models/Provider');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const paymentService = require('../services/paymentService');

const createOrder = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const commissionPercent = Number(process.env.PLATFORM_COMMISSION_PERCENT || 10);
  const platformCommission = Number(((booking.totalAmount * commissionPercent) / 100).toFixed(2));
  const providerEarning = Number((booking.totalAmount - platformCommission).toFixed(2));

  const order = await paymentService.createOrder({
    amountInr: booking.totalAmount,
    receipt: `rcpt_${booking._id}`,
  });

  await Payment.create({
    booking: booking._id,
    customer: req.user._id,
    provider: booking.provider,
    amount: booking.totalAmount,
    platformCommission,
    providerEarning,
    razorpayOrderId: order.id,
    gateway: order.gateway,
    status: 'created',
  });

  res.status(200).json({
    success: true,
    order,
    keyId: process.env.RAZORPAY_KEY_ID || null,
    isDevFallback: order.gateway === 'dev-fallback',
  });
});

const verifyPayment = asyncHandler(async (req, res) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;
  const payment = await Payment.findOne({ razorpayOrderId });
  if (!payment) throw new ApiError(404, 'Payment order not found');

  const isValid = paymentService.verifySignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    gateway: payment.gateway,
  });

  if (!isValid) throw new ApiError(400, 'Payment signature verification failed');

  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.status = 'paid';
  await payment.save();

  await Booking.findByIdAndUpdate(payment.booking, {
    paymentStatus: 'paid',
    status: 'Confirmed',
  });

  res.status(200).json({ success: true, payment });
});

const getHistory = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') {
    filter.customer = req.user._id;
  } else if (req.user.role === 'provider') {
    const provider = await Provider.findOne({ user: req.user._id });
    filter.provider = provider ? provider._id : null;
  }
  const payments = await Payment.find(filter)
    .populate({ path: 'booking', populate: { path: 'service', select: 'title' } })
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, payments });
});

module.exports = { createOrder, verifyPayment, getHistory };
