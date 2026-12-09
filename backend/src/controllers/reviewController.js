const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;
  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const existing = await Review.findOne({ booking: bookingId });
  if (existing) throw new ApiError(409, 'You have already reviewed this booking');

  const review = await Review.create({
    booking: booking._id,
    customer: req.user._id,
    provider: booking.provider,
    service: booking.service,
    rating: Number(rating),
    comment,
  });

  const [providerReviews, serviceReviews] = await Promise.all([
    Review.find({ provider: booking.provider, isVisible: true }),
    Review.find({ service: booking.service, isVisible: true }),
  ]);

  const provAvg =
    providerReviews.reduce((acc, r) => acc + r.rating, 0) / (providerReviews.length || 1);
  const srvAvg =
    serviceReviews.reduce((acc, r) => acc + r.rating, 0) / (serviceReviews.length || 1);

  await Promise.all([
    Provider.findByIdAndUpdate(booking.provider, {
      rating: Number(provAvg.toFixed(1)),
      numReviews: providerReviews.length,
    }),
    Service.findByIdAndUpdate(booking.service, {
      rating: Number(srvAvg.toFixed(1)),
      numReviews: serviceReviews.length,
    }),
  ]);

  res.status(201).json({ success: true, review });
});

const getProviderReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ provider: req.params.providerId, isVisible: true })
    .populate('customer', 'name avatar')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, reviews });
});

const getMyReviews = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) return res.status(200).json({ success: true, reviews: [] });
  const reviews = await Review.find({ provider: provider._id })
    .populate('customer', 'name avatar')
    .populate('service', 'title')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, reviews });
});

module.exports = { createReview, getProviderReviews, getMyReviews };
