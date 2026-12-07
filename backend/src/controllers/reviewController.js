const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');

const recalculateRatings = async (providerId, serviceId) => {
  const providerReviews = await Review.find({ provider: providerId, isVisible: true });
  const providerAvg =
    providerReviews.length > 0
      ? Number(
          (providerReviews.reduce((acc, r) => acc + r.rating, 0) / providerReviews.length).toFixed(2)
        )
      : 0;

  await Provider.findByIdAndUpdate(providerId, {
    rating: providerAvg,
    numReviews: providerReviews.length,
  });

  if (serviceId) {
    const serviceReviews = await Review.find({ service: serviceId, isVisible: true });
    const serviceAvg =
      serviceReviews.length > 0
        ? Number(
            (serviceReviews.reduce((acc, r) => acc + r.rating, 0) / serviceReviews.length).toFixed(2)
          )
        : 0;

    await Service.findByIdAndUpdate(serviceId, {
      rating: serviceAvg,
      numReviews: serviceReviews.length,
    });
  }
};

// POST /api/reviews
const createReview = asyncHandler(async (req, res) => {
  const { bookingId, rating, comment } = req.body;

  const booking = await Booking.findById(bookingId).populate('provider');
  if (!booking) throw new ApiError(404, 'Booking not found');

  if (booking.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You can only review your own bookings');
  }

  if (booking.status !== 'Completed') {
    throw new ApiError(400, 'You can only review a completed booking');
  }

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this booking');
  }

  const review = await Review.create({
    booking: booking._id,
    customer: req.user._id,
    provider: booking.provider._id,
    service: booking.service,
    rating: Number(rating),
    comment,
  });

  await recalculateRatings(booking.provider._id, booking.service);

  await createNotification({
    recipient: booking.provider.user,
    type: 'review_new',
    title: 'New Customer Review',
    message: `${req.user.name} left a ${rating}-star review.`,
    relatedId: review._id,
    link: '/provider/reviews',
  });

  const populated = await review.populate('customer', 'name avatar');
  res.status(201).json({ success: true, message: 'Review submitted', review: populated });
});

// GET /api/reviews/provider/:providerId
const getProviderReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    provider: req.params.providerId,
    isVisible: true,
  })
    .populate('customer', 'name avatar')
    .populate('service', 'title')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: reviews.length, reviews });
});

// GET /api/reviews/my-reviews (provider)
const getMyProviderReviews = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  const reviews = await Review.find({ provider: provider._id })
    .populate('customer', 'name avatar')
    .populate('service', 'title')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, reviews });
});

module.exports = {
  createReview,
  getProviderReviews,
  getMyProviderReviews,
  recalculateRatings,
};
