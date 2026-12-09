const User = require('../models/User');
const Provider = require('../models/Provider');
const Service = require('../models/Service');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendTokenResponse } = require('../utils/generateToken');
const { uploadFile } = require('../services/cloudinaryService');
const { calculateDistanceKm } = require('../utils/distanceCalculator');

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

  const coords = [Number(longitude || 80.2707), Number(latitude || 13.0827)];
  let avatarUrl = '/images/default-avatar.png';
  const documents = [];

  if (req.files?.avatar?.[0]) {
    const uploaded = await uploadFile(req.files.avatar[0], 'lsf/profiles');
    if (uploaded) avatarUrl = uploaded.url;
  }

  if (req.files?.documents?.length) {
    for (const docFile of req.files.documents) {
      const uploadedDoc = await uploadFile(docFile, 'lsf/documents');
      if (uploadedDoc) documents.push({ title: docFile.originalname, url: uploadedDoc.url });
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

  return sendTokenResponse(user, 201, res, 'Provider registered successfully');
});

const getProviders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12, search, category, sort = 'rating' } = req.query;
  const filter = { verificationStatus: 'approved' };
  if (category) filter.categories = category;

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (safePage - 1) * safeLimit;

  let sortOption = { rating: -1, completedBookings: -1 };
  if (sort === 'completedBookings' || sort === 'jobs') {
    sortOption = { completedBookings: -1, rating: -1 };
  } else if (sort === 'experience') {
    sortOption = { experienceYears: -1, rating: -1 };
  }

  let providers = await Provider.find(filter)
    .populate('user', 'name email phone avatar isActive')
    .populate('categories', 'name slug icon')
    .sort(sortOption)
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

const getNearbyProviders = asyncHandler(async (req, res) => {
  const { lat, lng, radius = 20, category, minRating } = req.query;
  if (!lat || !lng) throw new ApiError(400, 'Latitude (lat) and longitude (lng) are required');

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

  res.status(200).json({ success: true, count: enriched.length, providers: enriched });
});

const getProviderById = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id)
    .populate('user', 'name avatar phone email')
    .populate('categories', 'name slug icon');
  if (!provider) throw new ApiError(404, 'Provider not found');

  const [services, reviews] = await Promise.all([
    Service.find({ provider: provider._id, isActive: true }).populate('category', 'name slug'),
    Review.find({ provider: provider._id, isVisible: true })
      .populate('customer', 'name avatar')
      .sort({ createdAt: -1 }),
  ]);

  res.status(200).json({ success: true, provider, services, reviews });
});

const updateProfile = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  const { businessName, bio, hourlyRate, experienceYears, serviceRadiusKm } = req.body;
  if (businessName !== undefined) provider.businessName = businessName;
  if (bio !== undefined) provider.bio = bio;
  if (hourlyRate !== undefined) provider.hourlyRate = Number(hourlyRate);
  if (experienceYears !== undefined) provider.experienceYears = Number(experienceYears);
  if (serviceRadiusKm !== undefined) provider.serviceRadiusKm = Number(serviceRadiusKm);

  await provider.save();
  res.status(200).json({ success: true, provider });
});

const updateAvailability = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');
  provider.isAvailable = Boolean(req.body.isAvailable);
  await provider.save();
  res.status(200).json({ success: true, provider });
});

module.exports = {
  registerProvider,
  getProviders,
  getNearbyProviders,
  getProviderById,
  updateProfile,
  updateAvailability,
};
