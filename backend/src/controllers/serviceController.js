const Service = require('../models/Service');
const Provider = require('../models/Provider');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadFile } = require('../services/cloudinaryService');
const { calculateDistanceKm } = require('../utils/distanceCalculator');

// GET /api/services
const getServices = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    minRating,
    lat,
    lng,
    radius,
    sort = 'rating',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true };
  if (category) filter.category = category;
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (minRating) filter.rating = { $gte: Number(minRating) };
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } },
    ];
  }

  let sortOption = { rating: -1, createdAt: -1 };
  if (sort === 'price_asc') sortOption = { price: 1 };
  if (sort === 'price_desc') sortOption = { price: -1 };
  if (sort === 'newest') sortOption = { createdAt: -1 };

  const allServices = await Service.find(filter)
    .populate({
      path: 'provider',
      populate: { path: 'user', select: 'name avatar phone' },
    })
    .populate('category', 'name slug icon')
    .sort(sortOption);

  // Filter to approved providers & optional distance filter
  const userCoords = lat && lng ? [Number(lng), Number(lat)] : null;
  const maxDist = radius ? Number(radius) : null;

  let results = allServices
    .filter((s) => s.provider && s.provider.verificationStatus === 'approved')
    .map((s) => {
      const obj = s.toObject();
      if (userCoords && s.provider.location?.coordinates) {
        obj.distanceKm = calculateDistanceKm(userCoords, s.provider.location.coordinates);
      }
      return obj;
    });

  if (userCoords && maxDist) {
    results = results.filter((s) => s.distanceKm !== null && s.distanceKm <= maxDist);
  }

  if (sort === 'distance' && userCoords) {
    results.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 12));
  const total = results.length;
  const startIndex = (safePage - 1) * safeLimit;
  const paginated = results.slice(startIndex, startIndex + safeLimit);

  res.status(200).json({
    success: true,
    count: paginated.length,
    total,
    page: safePage,
    pages: Math.ceil(total / safeLimit) || 1,
    services: paginated,
  });
});

// GET /api/services/my-services (provider)
const getMyServices = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  const services = await Service.find({ provider: provider._id })
    .populate('category', 'name slug icon')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, services });
});

// GET /api/services/:id
const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id)
    .populate({
      path: 'provider',
      populate: [
        { path: 'user', select: 'name avatar phone email' },
        { path: 'categories', select: 'name slug' },
      ],
    })
    .populate('category', 'name slug icon');

  if (!service) throw new ApiError(404, 'Service not found');

  res.status(200).json({ success: true, service });
});

// POST /api/services (provider)
const createService = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  if (provider.verificationStatus !== 'approved') {
    throw new ApiError(403, 'Your provider account must be approved by an admin before adding services');
  }

  const { title, description, category, price, priceType, durationMinutes, tags } = req.body;

  const images = [];
  if (req.files?.length) {
    for (const file of req.files) {
      const uploaded = await uploadFile(file, 'lsf/services');
      if (uploaded) images.push(uploaded.url);
    }
  }

  const parsedTags =
    typeof tags === 'string'
      ? tags.split(',').map((t) => t.trim()).filter(Boolean)
      : Array.isArray(tags)
      ? tags
      : [];

  const service = await Service.create({
    provider: provider._id,
    category,
    title,
    description,
    price: Number(price),
    priceType: priceType || 'fixed',
    durationMinutes: Number(durationMinutes || 60),
    images: images.length ? images : ['/images/service-placeholder.png'],
    tags: parsedTags,
  });

  const populated = await service.populate('category', 'name slug icon');
  res.status(201).json({ success: true, message: 'Service created', service: populated });
});

// PUT /api/services/:id (provider)
const updateService = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  const service = await Service.findById(req.params.id);
  if (!service) throw new ApiError(404, 'Service not found');

  if (service.provider.toString() !== provider._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to update this service');
  }

  const fields = ['title', 'description', 'category', 'price', 'priceType', 'durationMinutes', 'isActive', 'tags'];
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      service[field] = req.body[field];
    }
  }

  await service.save();
  const populated = await service.populate('category', 'name slug icon');
  res.status(200).json({ success: true, message: 'Service updated', service: populated });
});

// DELETE /api/services/:id (provider or admin)
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new ApiError(404, 'Service not found');

  if (req.user.role !== 'admin') {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider || service.provider.toString() !== provider._id.toString()) {
      throw new ApiError(403, 'You are not authorized to delete this service');
    }
  }

  await service.deleteOne();
  res.status(200).json({ success: true, message: 'Service deleted' });
});

module.exports = {
  getServices,
  getMyServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
};
