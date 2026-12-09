const crypto = require('crypto');
const User = require('../models/User');
const Provider = require('../models/Provider');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendTokenResponse } = require('../utils/generateToken');
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../services/emailService');
const { getRequestIp, recordAuditLog, notifySuperAdmins } = require('../utils/adminAudit');

const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role = 'customer', address, location, categories, categoryId } =
    req.body;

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
    location: location || { type: 'Point', coordinates: [80.2707, 13.0827] },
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

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || user.isDeleted) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive || user.accountStatus !== 'active') {
    const msg =
      user.accountStatus === 'inactive'
        ? 'Your account is inactive. Please contact admin.'
        : 'Your account has been suspended. Please contact admin.';
    throw new ApiError(403, msg);
  }

  const ip = getRequestIp(req);
  const device = String(req.headers['user-agent'] || 'Unknown Device').slice(0, 120);
  const isMatch = await user.comparePassword(password);

  if (!isMatch) {
    if (user.role === 'admin') {
      user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;
      user.loginHistory = [
        { ip, device, status: 'failed', suspicious: user.failedLoginAttempts >= 3 },
        ...(user.loginHistory || []),
      ].slice(0, 20);

      if (user.failedLoginAttempts >= 3) {
        user.securityAlerts = [
          {
            title: 'Multiple Failed Admin Logins',
            message: `${user.failedLoginAttempts} failed login attempts from ${ip || 'unknown IP'}`,
            severity: 'critical',
          },
          ...(user.securityAlerts || []),
        ].slice(0, 20);

        await notifySuperAdmins({
          title: 'Security Alert: Failed Admin Logins',
          message: `Multiple failed login attempts (${user.failedLoginAttempts}) on admin account ${user.email}.`,
          link: `/admin/admins/${user._id}`,
        });
      }

      await user.save({ validateBeforeSave: false });
      await recordAuditLog({
        adminId: user._id,
        action: 'ADMIN_LOGIN_FAILED',
        targetUser: user._id,
        ipAddress: ip,
        result: 'failed',
        details: `Failed login attempt from ${device}`,
      });
    }
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.role === 'admin') {
    const isSuspicious = Boolean(user.lastLoginIp && ip && user.lastLoginIp !== ip);
    user.failedLoginAttempts = 0;
    user.lastLoginIp = ip;
    user.loginHistory = [
      { ip, device, status: 'success', suspicious: isSuspicious },
      ...(user.loginHistory || []),
    ].slice(0, 20);

    const sessionId = crypto.randomBytes(12).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    user.activeSessions = [
      { sessionId, ip, device, createdAt: new Date(), expiresAt },
      ...(user.activeSessions || []).filter((s) => !s.expiresAt || s.expiresAt > new Date()),
    ].slice(0, 10);

    if (isSuspicious) {
      user.securityAlerts = [
        {
          title: 'New Login IP Detected',
          message: `Admin signed in from new IP ${ip} (${device})`,
          severity: 'warning',
        },
        ...(user.securityAlerts || []),
      ].slice(0, 20);

      await notifySuperAdmins({
        title: 'Suspicious Admin Login',
        message: `${user.name} (${user.email}) signed in from a new IP (${ip}).`,
        link: `/admin/admins/${user._id}`,
      });
    }

    await recordAuditLog({
      adminId: user._id,
      action: 'ADMIN_LOGGED_IN',
      targetUser: user._id,
      ipAddress: ip,
      result: 'success',
      details: `Admin logged in from ${device}`,
    });
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  return sendTokenResponse(user, 200, res, 'Logged in successfully');
});

const logout = asyncHandler(async (req, res) => {
  res.cookie('token', '', { httpOnly: true, expires: new Date(0) });
  res.status(200).json({ success: true, message: 'Logged out successfully' });
});

const getMe = asyncHandler(async (req, res) => {
  let providerProfile = null;
  if (req.user.role === 'provider') {
    providerProfile = await Provider.findOne({ user: req.user._id }).populate(
      'categories',
      'name slug'
    );
  }
  res.status(200).json({ success: true, user: req.user, providerProfile });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) throw new ApiError(400, 'Email is required');

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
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

const resetPassword = asyncHandler(async (req, res) => {
  const tokenParam = req.params.token || req.body.token;
  if (!tokenParam) throw new ApiError(400, 'Reset token is required');

  const hashedToken = crypto.createHash('sha256').update(tokenParam).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  }).select('+password');

  if (!user) throw new ApiError(400, 'Invalid or expired password reset token');
  if (!req.body.password || req.body.password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters');
  }

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  return sendTokenResponse(user, 200, res, 'Password reset successful');
});

module.exports = { register, login, logout, getMe, forgotPassword, resetPassword };
