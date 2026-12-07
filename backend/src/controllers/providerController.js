const User = require('../models/User');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendTokenResponse } = require('../utils/generateToken');
const { uploadFile } = require('../services/cloudinaryService');
const { calculateDistanceKm } = require('../utils/distanceCalculator');

// POST /api/providers/register
const registerProvider = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone,
    password,
    businessName,
    bio,
    categories,
    skills,
    experienceYears,
    hourlyRate,
    serviceRadiusKm,
    address,
    longitude,
    latitude,
  } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const coords = [Number(longitude || 77.5946), Number(latitude || 12.9716)];
  let avatarUrl = '/images/default-avatar.png';
  const documents = [];

  if (req.files?.avatar?.[0]) {
    const uploaded = await uploadFile(req.files.avatar[0], 'lsf/profiles');
    if (uploaded) avatarUrl = uploaded.url;
  }

  if (req.files?.documents?.length) {
    for (const docFile of req.files.documents) {
      const uploadedDoc = await uploadFile(docFile, 'lsf/documents');
      if (uploadedDoc) {
        documents.push({ title: docFile.originalname, url: uploadedDoc.url });
      }
    }
  }

  const parsedAddress = typeof address === 'string' ? JSON.parse(address) : address || {};
  const parsedCategories =
    typeof categories === 'string'
      ? JSON.parse(categories)
      : Array.isArray(categories)
      ? categories
      : [];
  const parsedSkills =
    typeof skills === 'string'
      ? skills.split(',').map((s) => s.trim()).filter(Boolean)
      : Array.isArray(skills)
      ? skills
      : [];

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: 'provider',
    avatar: avatarUrl,
    address: parsedAddress,
    location: { type: 'Point', coordinates: coords },
  });

  const provider = await Provider.create({
    user: user._id,
    businessName: businessName || `${name} Services`,
    bio: bio || '',
    categories: parsedCategories,
    skills: parsedSkills,
    experienceYears: Number(experienceYears || 0),
    hourlyRate: Number(hourlyRate || 300),
    serviceRadiusKm: Number(serviceRadiusKm || 15),
    address: parsedAddress,
    location: { type: 'Point', coordinates: coords },
    documents,
    verificationStatus: 'pending',
  });

  return sendTokenResponse(user, 201, res, 'Provider registered and awaiting admin verification');
});

// GET /api/providers
const getProviders = asyncHandler(async (req, res) => {
  const { category, minRating, maxPrice, search, featured, page = 1, limit = 12 } = req.query;

  const filter = { verificationStatus: 'approved' };
  if (category) filter.categories = category;
  if (minRating) filter.rating = { $gte: Number(minRating) };
  if (maxPrice) filter.hourlyRate = { $lte: Number(maxPrice) };
  if (featured === 'true') filter.isFeatured = true;

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (safePage - 1) * safeLimit;

  let providers = await Provider.find(filter)
    .populate('user', 'name email phone avatar isActive')
    .populate('categories', 'name slug icon')
    .sort({ rating: -1, completedBookings: -1 })
    .skip(skip)
    .limit(safeLimit);

  if (search) {
    const q = search.toLowerCase();
    providers = providers.filter(
      (p) =>
        p.businessName?.toLowerCase().includes(q) ||
        p.user?.name?.toLowerCase().includes(q) ||
        p.skills?.some((s) => s.toLowerCase().includes(q))
    );
  }

  const total = await Provider.countDocuments(filter);

  res.status(200).json({
    success: true,
    count: providers.length,
    total,
    page: safePage,
    pages: Math.ceil(total / safeLimit) || 1,
    providers,
  });
});

// GET /api/providers/nearby?lat=12.9716&lng=77.5946&radius=15&category=...
const getNearbyProviders = asyncHandler(async (req, res) => {
  const { lat, lng, radius = 20, category, minRating } = req.query;

  if (!lat || !lng) {
    throw new ApiError(400, 'Latitude (lat) and longitude (lng) are required');
  }

  const userCoords = [Number(lng), Number(lat)];
  const maxDistanceMeters = Number(radius) * 1000;

  const query = {
    verificationStatus: 'approved',
    isAvailable: true,
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: userCoords },
        $maxDistance: maxDistanceMeters,
      },
    },
  };

  if (category) query.categories = category;
  if (minRating) query.rating = { $gte: Number(minRating) };

  const providers = await Provider.find(query)
    .populate('user', 'name avatar phone')
    .populate('categories', 'name slug icon')
    .limit(50);

  const enriched = providers.map((p) => {
    const obj = p.toObject();
    obj.distanceKm = calculateDistanceKm(userCoords, p.location.coordinates);
    return obj;
  });

  res.status(200).json({
    success: true,
    count: enriched.length,
    providers: enriched,
  });
});

// GET /api/providers/:id
const getProviderById = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id)
    .populate('user', 'name email phone avatar createdAt')
    .populate('categories', 'name slug icon');

  if (!provider) {
    throw new ApiError(404, 'Provider not found');
  }

  const services = await Service.find({ provider: provider._id, isActive: true }).populate(
    'category',
    'name slug'
  );

  const reviews = await Review.find({ provider: provider._id, isVisible: true })
    .populate('customer', 'name avatar')
    .populate('service', 'title')
    .sort({ createdAt: -1 })
    .limit(20);

  res.status(200).json({
    success: true,
    provider,
    services,
    reviews,
  });
});

// PUT /api/providers/profile
const updateProviderProfile = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  const allowedFields = [
    'businessName',
    'bio',
    'categories',
    'skills',
    'experienceYears',
    'hourlyRate',
    'serviceRadiusKm',
    'address',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      provider[field] = req.body[field];
    }
  }

  if (req.body.location?.coordinates?.length === 2) {
    provider.location = {
      type: 'Point',
      coordinates: req.body.location.coordinates.map(Number),
    };
  }

  await provider.save();
  const populated = await Provider.findById(provider._id)
    .populate('user', 'name email phone avatar')
    .populate('categories', 'name slug');

  res.status(200).json({
    success: true,
    message: 'Provider profile updated',
    provider: populated,
  });
});

// PUT /api/providers/availability
const updateAvailability = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  if (typeof req.body.isAvailable === 'boolean') {
    provider.isAvailable = req.body.isAvailable;
  }
  if (Array.isArray(req.body.workingHours)) {
    provider.workingHours = req.body.workingHours;
  }

  await provider.save();
  res.status(200).json({
    success: true,
    message: 'Availability updated',
    isAvailable: provider.isAvailable,
    workingHours: provider.workingHours,
  });
});

module.exports = {
  registerProvider,
  getProviders,
  getNearbyProviders,
  getProviderById,
  updateProviderProfile,
  updateAvailability,
};
