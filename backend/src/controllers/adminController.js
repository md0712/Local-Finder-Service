const mongoose = require('mongoose');
const User = require('../models/User');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const AuditLog = require('../models/AuditLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const resolveAccountStatus = (user) =>
  user.accountStatus || (user.isActive ? 'active' : 'suspended');

const recordAuditLog = async ({
  adminId,
  action,
  targetUser = null,
  targetProvider = null,
  details = '',
  metadata = {},
}) => {
  await AuditLog.create({
    admin: adminId,
    action,
    targetUser,
    targetProvider,
    details,
    metadata,
  });
};

const getDashboard = asyncHandler(async (req, res) => {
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
      .populate('customer', 'name')
      .populate('service', 'title')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const totalRevenue = paidPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

  res.status(200).json({
    success: true,
    stats: {
      totalCustomers,
      totalProviders,
      pendingProviders,
      totalServices,
      totalBookings,
      totalRevenue,
    },
    recentBookings,
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const {
    search = '',
    role = 'all',
    status = 'all',
    dateFrom = '',
    dateTo = '',
    sort = 'newest',
    page = 1,
    limit = 20,
  } = req.query;

  const baseFilter = { isDeleted: { $ne: true }, role: { $in: ['customer', 'provider'] } };
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    totalCustomers,
    totalProviders,
    activeUsers,
    inactiveUsers,
    suspendedUsers,
    newRegistrations,
  ] = await Promise.all([
    User.countDocuments(baseFilter),
    User.countDocuments({ ...baseFilter, role: 'customer' }),
    User.countDocuments({ ...baseFilter, role: 'provider' }),
    User.countDocuments({
      ...baseFilter,
      $or: [
        { accountStatus: 'active' },
        { accountStatus: { $exists: false }, isActive: true },
      ],
    }),
    User.countDocuments({ ...baseFilter, accountStatus: 'inactive' }),
    User.countDocuments({
      ...baseFilter,
      $or: [
        { accountStatus: 'suspended' },
        { accountStatus: { $exists: false }, isActive: false },
      ],
    }),
    User.countDocuments({ ...baseFilter, createdAt: { $gte: thirtyDaysAgo } }),
  ]);

  const filter = { ...baseFilter };
  if (role && role !== 'all') {
    filter.role = role;
  }

  if (status && status !== 'all') {
    if (status === 'active') {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { accountStatus: 'active' },
            { accountStatus: { $exists: false }, isActive: true },
          ],
        },
      ];
    } else if (status === 'suspended') {
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { accountStatus: 'suspended' },
            { accountStatus: { $exists: false }, isActive: false },
          ],
        },
      ];
    } else {
      filter.accountStatus = status;
    }
  }

  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    const regex = new RegExp(trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const searchOr = [
      { name: regex },
      { email: regex },
      { phone: regex },
      { userCode: regex },
    ];
    if (mongoose.Types.ObjectId.isValid(trimmedSearch)) {
      searchOr.push({ _id: new mongoose.Types.ObjectId(trimmedSearch) });
    }
    filter.$and = [...(filter.$and || []), { $or: searchOr }];
  }

  const matchedUsers = await User.find(filter)
    .sort({ createdAt: sort === 'oldest' ? 1 : -1 })
    .lean();

  const userIds = matchedUsers.map((u) => u._id);
  const providers = await Provider.find({ user: { $in: userIds } })
    .populate('categories', 'name slug')
    .lean();
  const providerByUserId = new Map(providers.map((p) => [String(p.user), p]));
  const providerIds = providers.map((p) => p._id);

  const [customerBookingCounts, providerBookingCounts] = await Promise.all([
    Booking.aggregate([
      { $match: { customer: { $in: userIds } } },
      { $group: { _id: '$customer', count: { $sum: 1 } } },
    ]),
    providerIds.length
      ? Booking.aggregate([
          { $match: { provider: { $in: providerIds } } },
          { $group: { _id: '$provider', count: { $sum: 1 } } },
        ])
      : [],
  ]);

  const custCountMap = new Map(customerBookingCounts.map((c) => [String(c._id), c.count]));
  const provCountMap = new Map(providerBookingCounts.map((c) => [String(c._id), c.count]));

  let enriched = matchedUsers.map((u) => {
    const prov = providerByUserId.get(String(u._id)) || null;
    const totalBookings =
      u.role === 'provider' && prov
        ? provCountMap.get(String(prov._id)) || 0
        : custCountMap.get(String(u._id)) || 0;

    return {
      ...u,
      userCode: u.userCode || `USR-${String(u._id).slice(-6).toUpperCase()}`,
      accountStatus: resolveAccountStatus(u),
      totalBookings,
      providerProfile: prov
        ? {
            _id: prov._id,
            businessName: prov.businessName,
            verificationStatus: prov.verificationStatus,
            rating: prov.rating,
            numReviews: prov.numReviews,
            completedBookings: prov.completedBookings,
            categories: prov.categories,
          }
        : null,
    };
  });

  if (sort === 'most_bookings') {
    enriched.sort((a, b) => b.totalBookings - a.totalBookings || new Date(b.createdAt) - new Date(a.createdAt));
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const total = enriched.length;
  const pages = Math.max(1, Math.ceil(total / safeLimit));
  const paginated = enriched.slice((safePage - 1) * safeLimit, safePage * safeLimit);

  res.status(200).json({
    success: true,
    users: paginated,
    total,
    page: safePage,
    pages,
    stats: {
      totalUsers,
      totalCustomers,
      totalProviders,
      activeUsers,
      inactiveUsers,
      suspendedUsers,
      newRegistrations,
    },
  });
});

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).lean();
  if (!user || user.isDeleted) throw new ApiError(404, 'User not found');

  const providerProfile =
    user.role === 'provider'
      ? await Provider.findOne({ user: user._id }).populate('categories', 'name slug').lean()
      : null;

  const bookingFilter =
    user.role === 'provider' && providerProfile
      ? { provider: providerProfile._id }
      : { customer: user._id };

  const reviewFilter =
    user.role === 'provider' && providerProfile
      ? { provider: providerProfile._id }
      : { customer: user._id };

  const [bookings, reviews, auditLogs] = await Promise.all([
    Booking.find(bookingFilter)
      .populate('customer', 'name email phone')
      .populate({ path: 'provider', populate: { path: 'user', select: 'name email phone' } })
      .populate('service', 'title price')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    Review.find(reviewFilter)
      .populate('customer', 'name avatar')
      .populate('provider', 'businessName')
      .populate('service', 'title')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    AuditLog.find({ targetUser: user._id })
      .populate('admin', 'name email')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean(),
  ]);

  const bookingIds = bookings.map((b) => b._id);
  const payments = bookingIds.length
    ? await Payment.find({ booking: { $in: bookingIds } })
        .populate('booking', 'bookingCode totalAmount scheduledDate status')
        .sort({ createdAt: -1 })
        .lean()
    : [];

  const totalBookings = bookings.length;
  const completedBookings = bookings.filter((b) => b.status === 'Completed').length;
  const cancelledBookings = bookings.filter((b) => b.status === 'Cancelled').length;

  const stats = {
    totalBookings,
    completedBookings,
    cancelledBookings,
    totalReviews: reviews.length,
    totalJobs: user.role === 'provider' ? totalBookings : undefined,
    completedJobs:
      user.role === 'provider'
        ? Math.max(completedBookings, providerProfile?.completedBookings || 0)
        : undefined,
    averageRating: user.role === 'provider' ? providerProfile?.rating || 0 : undefined,
  };

  res.status(200).json({
    success: true,
    user: {
      ...user,
      userCode: user.userCode || `USR-${String(user._id).slice(-6).toUpperCase()}`,
      accountStatus: resolveAccountStatus(user),
    },
    providerProfile,
    stats,
    bookings,
    payments,
    reviews,
    auditLogs,
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.isDeleted) throw new ApiError(404, 'User not found');

  const { name, phone, address, role } = req.body;
  if (name !== undefined) user.name = String(name).trim();
  if (phone !== undefined) user.phone = String(phone).trim();
  if (address !== undefined && typeof address === 'object') {
    user.address = {
      ...user.address?.toObject?.(),
      ...address,
    };
  }
  if (role && ['customer', 'provider', 'admin'].includes(role)) {
    if (String(user._id) === String(req.user._id) && role !== user.role) {
      throw new ApiError(400, 'You cannot change your own admin role');
    }
    user.role = role;
  }

  await user.save();

  await recordAuditLog({
    adminId: req.user._id,
    action: 'USER_UPDATED',
    targetUser: user._id,
    details: `Updated profile details for ${user.name} (${user.email})`,
  });

  res.status(200).json({
    success: true,
    user: {
      ...user.toObject(),
      accountStatus: resolveAccountStatus(user),
    },
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.isDeleted) throw new ApiError(404, 'User not found');

  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot suspend or deactivate your own account');
  }

  const previousStatus = resolveAccountStatus(user);
  let nextStatus = req.body.accountStatus;
  if (!nextStatus && req.body.isActive !== undefined) {
    nextStatus = req.body.isActive ? 'active' : 'suspended';
  }
  if (!['active', 'inactive', 'suspended'].includes(nextStatus)) {
    throw new ApiError(400, 'Invalid account status. Use active, inactive, or suspended');
  }

  user.accountStatus = nextStatus;
  user.isActive = nextStatus === 'active';
  user.suspendedReason =
    nextStatus === 'suspended' ? String(req.body.reason || 'Suspended by administrator') : '';
  await user.save();

  let action = 'USER_ACTIVATED';
  if (nextStatus === 'suspended') action = 'USER_SUSPENDED';
  else if (nextStatus === 'inactive') action = 'USER_DEACTIVATED';
  else if (previousStatus === 'suspended') action = 'USER_RESTORED';

  await recordAuditLog({
    adminId: req.user._id,
    action,
    targetUser: user._id,
    details: `Changed account status from ${previousStatus} to ${nextStatus}${
      req.body.reason ? `: ${req.body.reason}` : ''
    }`,
    metadata: { previousStatus, nextStatus },
  });

  res.status(200).json({
    success: true,
    user: {
      ...user.toObject(),
      accountStatus: resolveAccountStatus(user),
    },
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.isDeleted) throw new ApiError(404, 'User not found');

  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  user.isDeleted = true;
  user.deletedAt = new Date();
  user.accountStatus = 'inactive';
  user.isActive = false;
  await user.save();

  if (user.role === 'provider') {
    const provider = await Provider.findOne({ user: user._id });
    if (provider) {
      await Service.updateMany({ provider: provider._id }, { isActive: false });
    }
  }

  await recordAuditLog({
    adminId: req.user._id,
    action: 'USER_DELETED',
    targetUser: user._id,
    details: `Soft-deleted user ${user.name} (${user.email}); booking and payment records retained`,
  });

  res.status(200).json({
    success: true,
    message: 'User account deleted. Booking and payment records have been retained.',
  });
});

const getProviders = asyncHandler(async (req, res) => {
  const providers = await Provider.find()
    .populate('user', 'name email phone')
    .populate('categories', 'name')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, providers });
});

const verifyProvider = asyncHandler(async (req, res) => {
  const { verificationStatus } = req.body;
  const provider = await Provider.findByIdAndUpdate(
    req.params.id,
    { verificationStatus },
    { new: true }
  );
  if (!provider) throw new ApiError(404, 'Provider not found');

  await recordAuditLog({
    adminId: req.user._id,
    action: 'PROVIDER_VERIFIED',
    targetUser: provider.user,
    targetProvider: provider._id,
    details: `Updated provider verification status to ${verificationStatus}`,
    metadata: { verificationStatus },
  });

  res.status(200).json({ success: true, provider });
});

const getBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find()
    .populate('customer', 'name')
    .populate({ path: 'provider', populate: { path: 'user', select: 'name' } })
    .populate('service', 'title')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, bookings });
});

const getReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find()
    .populate('customer', 'name')
    .populate('provider', 'businessName')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, reviews });
});

const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { isVisible: Boolean(req.body.isVisible) },
    { new: true }
  );
  if (!review) throw new ApiError(404, 'Review not found');
  res.status(200).json({ success: true, review });
});

const getReports = asyncHandler(async (req, res) => {
  const [bookingsByCategory, topProviders] = await Promise.all([
    Booking.aggregate([
      {
        $lookup: {
          from: 'services',
          localField: 'service',
          foreignField: '_id',
          as: 'svc',
        },
      },
      { $unwind: '$svc' },
      {
        $lookup: {
          from: 'categories',
          localField: 'svc.category',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: '$cat' },
      {
        $group: {
          _id: '$cat.name',
          bookings: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
    Provider.find({ verificationStatus: 'approved' })
      .sort({ rating: -1, completedBookings: -1 })
      .limit(5)
      .select('businessName rating numReviews completedBookings'),
  ]);

  res.status(200).json({
    success: true,
    reports: { bookingsByCategory, topProviders },
  });
});

module.exports = {
  getDashboard,
  getUsers,
  getUserById,
  updateUser,
  updateUserStatus,
  deleteUser,
  getProviders,
  verifyProvider,
  getBookings,
  getReviews,
  moderateReview,
  getReports,
};
