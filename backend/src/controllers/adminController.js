const User = require('../models/User');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { createNotification } = require('../services/notificationService');
const { recalculateRatings } = require('./reviewController');

// GET /api/admin/dashboard
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalCustomers,
    totalProviders,
    pendingProviders,
    totalServices,
    totalBookings,
    paidPayments,
    recentBookings,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    Provider.countDocuments(),
    Provider.countDocuments({ verificationStatus: 'pending' }),
    Service.countDocuments(),
    Booking.countDocuments(),
    Payment.find({ status: 'paid' }),
    Booking.find()
      .populate('customer', 'name email')
      .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
      .populate('service', 'title')
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const totalRevenue = paidPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalCommission = paidPayments.reduce((sum, p) => sum + (p.platformCommission || 0), 0);

  const bookingsByStatus = await Booking.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  res.status(200).json({
    success: true,
    stats: {
      totalCustomers,
      totalProviders,
      pendingProviders,
      totalServices,
      totalBookings,
      totalRevenue,
      totalCommission,
    },
    bookingsByStatus,
    recentBookings,
  });
});

// GET /api/admin/users
const getAllUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: users.length, users });
});

// PUT /api/admin/users/:id/status
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Cannot suspend an admin user');

  user.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User ${user.isActive ? 'activated' : 'suspended'}`,
    user,
  });
});

// DELETE /api/admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (user.role === 'admin') throw new ApiError(400, 'Cannot delete an admin user');

  await Provider.deleteOne({ user: user._id });
  await user.deleteOne();

  res.status(200).json({ success: true, message: 'User deleted successfully' });
});

// GET /api/admin/providers
const getAllProviders = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status) filter.verificationStatus = status;

  const providers = await Provider.find(filter)
    .populate('user', 'name email phone avatar isActive')
    .populate('categories', 'name')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: providers.length, providers });
});

// PUT /api/admin/providers/:id/verify
const verifyProvider = asyncHandler(async (req, res) => {
  const { verificationStatus, rejectionReason } = req.body;
  if (!['approved', 'rejected', 'suspended', 'pending'].includes(verificationStatus)) {
    throw new ApiError(400, 'Invalid verification status');
  }

  const provider = await Provider.findById(req.params.id).populate('user');
  if (!provider) throw new ApiError(404, 'Provider not found');

  provider.verificationStatus = verificationStatus;
  if (rejectionReason !== undefined) provider.rejectionReason = rejectionReason;
  await provider.save();

  await createNotification({
    recipient: provider.user._id,
    type: 'provider_verified',
    title: `Provider Application ${verificationStatus.toUpperCase()}`,
    message:
      verificationStatus === 'approved'
        ? 'Congratulations! Your provider profile has been approved.'
        : `Your provider status is now ${verificationStatus}. ${rejectionReason || ''}`,
    relatedId: provider._id,
    link: '/provider/dashboard',
  });

  res.status(200).json({
    success: true,
    message: `Provider status updated to ${verificationStatus}`,
    provider,
  });
});

// GET /api/admin/bookings
const getAllBookings = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = {};
  if (status && status !== 'All') filter.status = status;

  const bookings = await Booking.find(filter)
    .populate('customer', 'name email phone')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name email' } })
    .populate('service', 'title price')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, count: bookings.length, bookings });
});

// GET /api/admin/reviews
const getAllReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find()
    .populate('customer', 'name email')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
    .populate('service', 'title')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, reviews });
});

// PUT /api/admin/reviews/:id/moderate
const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');

  review.isVisible = typeof req.body.isVisible === 'boolean' ? req.body.isVisible : !review.isVisible;
  if (req.body.moderationNote !== undefined) review.moderationNote = req.body.moderationNote;
  await review.save();

  await recalculateRatings(review.provider, review.service);

  res.status(200).json({ success: true, message: 'Review moderation updated', review });
});

// GET /api/admin/reports
const getReports = asyncHandler(async (req, res) => {
  const [revenueByMonth, topProviders, bookingsByCategory] = await Promise.all([
    Payment.aggregate([
      { $match: { status: 'paid' } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$amount' },
          commission: { $sum: '$platformCommission' },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Provider.find({ verificationStatus: 'approved' })
      .populate('user', 'name email')
      .sort({ completedBookings: -1, rating: -1 })
      .limit(10),
    Booking.aggregate([
      {
        $lookup: {
          from: 'services',
          localField: 'service',
          foreignField: '_id',
          as: 'serviceDoc',
        },
      },
      { $unwind: '$serviceDoc' },
      {
        $lookup: {
          from: 'categories',
          localField: 'serviceDoc.category',
          foreignField: '_id',
          as: 'categoryDoc',
        },
      },
      { $unwind: '$categoryDoc' },
      {
        $group: {
          _id: '$categoryDoc.name',
          bookings: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  res.status(200).json({
    success: true,
    reports: {
      revenueByMonth,
      topProviders,
      bookingsByCategory,
    },
  });
});

module.exports = {
  getDashboardStats,
  getAllUsers,
  toggleUserStatus,
  deleteUser,
  getAllProviders,
  verifyProvider,
  getAllBookings,
  getAllReviews,
  moderateReview,
  getReports,
};
