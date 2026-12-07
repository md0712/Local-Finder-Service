const User = require('../models/User');
const Favorite = require('../models/Favorite');
const Provider = require('../models/Provider');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { uploadFile } = require('../services/cloudinaryService');

// GET /api/users/profile
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({ success: true, user });
});

// PUT /api/users/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address, location } = req.body;
  const user = await User.findById(req.user._id);

  if (!user) throw new ApiError(404, 'User not found');

  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (address) {
    const parsedAddress = typeof address === 'string' ? JSON.parse(address) : address;
    user.address = { ...user.address?.toObject?.(), ...parsedAddress };
  }
  if (location) {
    const parsedLoc = typeof location === 'string' ? JSON.parse(location) : location;
    if (Array.isArray(parsedLoc?.coordinates) && parsedLoc.coordinates.length === 2) {
      user.location = { type: 'Point', coordinates: parsedLoc.coordinates.map(Number) };
    }
  }

  if (req.file) {
    const uploaded = await uploadFile(req.file, 'lsf/profiles');
    if (uploaded) user.avatar = uploaded.url;
  }

  await user.save();
  res.status(200).json({ success: true, message: 'Profile updated', user });
});

// DELETE /api/users/account
const deleteAccount = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { isActive: false });
  res.status(200).json({ success: true, message: 'Account deactivated successfully' });
});

// GET /api/users/favorites
const getFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ customer: req.user._id })
    .populate({
      path: 'provider',
      populate: [
        { path: 'user', select: 'name avatar phone email' },
        { path: 'categories', select: 'name slug' },
      ],
    })
    .sort({ createdAt: -1 });

  res.status(200).json({ success: true, favorites });
});

// POST /api/users/favorites/:providerId
const toggleFavorite = asyncHandler(async (req, res) => {
  const { providerId } = req.params;
  const provider = await Provider.findById(providerId);
  if (!provider) throw new ApiError(404, 'Provider not found');

  const existing = await Favorite.findOne({ customer: req.user._id, provider: providerId });
  if (existing) {
    await existing.deleteOne();
    return res.status(200).json({ success: true, isFavorite: false, message: 'Removed from favorites' });
  }

  await Favorite.create({ customer: req.user._id, provider: providerId });
  return res.status(201).json({ success: true, isFavorite: true, message: 'Added to favorites' });
});

module.exports = {
  getProfile,
  updateProfile,
  deleteAccount,
  getFavorites,
  toggleFavorite,
};
