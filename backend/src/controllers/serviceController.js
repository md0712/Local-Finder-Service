const Service = require('../models/Service');
const Provider = require('../models/Provider');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { calculateDistanceKm } = require('../utils/distanceCalculator');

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

  let sortOption = { rating: -1, numReviews: -1, createdAt: -1 };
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

const getMyServices = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');
  const services = await Service.find({ provider: provider._id })
    .populate('category', 'name slug icon')
    .sort({ createdAt: -1 });
  res.status(200).json({ success: true, services });
});

const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id)
    .populate({
      path: 'provider',
      populate: { path: 'user', select: 'name avatar phone' },
    })
    .populate('category', 'name slug icon');
  if (!service) throw new ApiError(404, 'Service not found');

  const reviews = await Review.find({ service: service._id, isVisible: true })
    .populate('customer', 'name avatar')
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, service, reviews });
});

const createService = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  const { title, description, category, price, priceType, durationMinutes } = req.body;
  if (!title || !category || price === undefined) {
    throw new ApiError(400, 'Title, category, and price are required');
  }

  const service = await Service.create({
    provider: provider._id,
    category,
    title,
    description: description || '',
    price: Number(price),
    priceType: priceType || 'fixed',
    durationMinutes: Number(durationMinutes || 60),
  });

  res.status(201).json({ success: true, service });
});

const updateService = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  const service = await Service.findOne({ _id: req.params.id, provider: provider._id });
  if (!service) throw new ApiError(404, 'Service not found');

  Object.assign(service, req.body);
  await service.save();
  res.status(200).json({ success: true, service });
});

const deleteService = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id });
  if (!provider) throw new ApiError(404, 'Provider profile not found');

  const service = await Service.findOne({ _id: req.params.id, provider: provider._id });
  if (!service) throw new ApiError(404, 'Service not found');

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
