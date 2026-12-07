const crypto = require('crypto');
const User = require('../models/User');
const Provider = require('../models/Provider');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendTokenResponse } = require('../utils/generateToken');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../services/emailService');

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role = 'customer', address, location, categories, categoryId } = req.body;

  if (role === 'admin') {
    throw new ApiError(403, 'Cannot self-register as admin');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role,
    address: address || {},
    location: location || { type: 'Point', coordinates: [77.5946, 12.9716] },
  });

  if (role === 'provider') {
    const providerCategories = Array.isArray(categories)
      ? categories
      : categoryId
      ? [categoryId]
      : [];
    await Provider.create({
      user: user._id,
      businessName: `${name} Services`,
      categories: providerCategories,
      address: address || {},
      location: user.location,
      verificationStatus: 'pending',
    });
  }

  sendWelcomeEmail(user).catch(() => {});

  return sendTokenResponse(user, 201, res, 'Account registered successfully');
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Please contact admin.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return sendTokenResponse(user, 200, res, 'Logged in successfully');
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 5 * 1000),
    httpOnly: true,
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  let providerProfile = null;
  if (req.user.role === 'provider') {
    providerProfile = await Provider.findOne({ user: req.user._id }).populate('categories', 'name slug');
  }

  res.status(200).json({
    success: true,
    user: req.user,
    providerProfile,
  });
});

// POST /api/auth/forgot-password
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return res.status(200).json({
      success: true,
      message: 'If that email exists, a password reset link has been sent.',
    });
  }

  const resetToken = user.getResetPasswordToken();
  await user.save({ validateBeforeSave: false });

  const clientUrl =
    process.env.CLIENT_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:5173');
  const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

  await sendPasswordResetEmail(user, resetUrl);

  res.status(200).json({
    success: true,
    message: 'Password reset instructions sent.',
    ...(process.env.NODE_ENV !== 'production' ? { devResetToken: resetToken } : {}),
  });
});

// POST /api/auth/reset-password/:token
const resetPassword = asyncHandler(async (req, res) => {
  const tokenParam = req.params.token || req.body.token;
  if (!tokenParam) {
    throw new ApiError(400, 'Reset token is required');
  }

  const hashedToken = crypto.createHash('sha256').update(tokenParam).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return sendTokenResponse(user, 200, res, 'Password reset successful');
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
};
