const User = require('../models/User');
const Provider = require('../models/Provider');
const Favorite = require('../models/Favorite');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, 'User not found');

  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address) user.address = { ...user.address, ...address };

  await user.save();
  res.status(200).json({ success: true, user });
});

const deleteAccount = asyncHandler(async (req, res) => {
  await Provider.deleteOne({ user: req.user._id });
  await Favorite.deleteMany({ user: req.user._id });
  await User.findByIdAndDelete(req.user._id);
  res.cookie('token', '', { httpOnly: true, expires: new Date(0) });
  res.status(200).json({ success: true, message: 'Account deleted successfully' });
});

const getFavorites = asyncHandler(async (req, res) => {
  const favs = await Favorite.find({ user: req.user._id }).populate({
    path: 'provider',
    populate: [
      { path: 'user', select: 'name avatar phone' },
      { path: 'categories', select: 'name slug' },
    ],
  });
  const favorites = favs.map((f) => f.provider).filter(Boolean);
  res.status(200).json({ success: true, favorites });
});

const toggleFavorite = asyncHandler(async (req, res) => {
  const { providerId } = req.params;
  const existing = await Favorite.findOne({ user: req.user._id, provider: providerId });
  if (existing) {
    await existing.deleteOne();
  } else {
    await Favorite.create({ user: req.user._id, provider: providerId });
  }
  const favs = await Favorite.find({ user: req.user._id }).populate('provider');
  res.status(200).json({
    success: true,
    favorites: favs.map((f) => f.provider).filter(Boolean),
  });
});

module.exports = { getProfile, updateProfile, deleteAccount, getFavorites, toggleFavorite };
