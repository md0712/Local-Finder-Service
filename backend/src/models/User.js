const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const { getDefaultPermissionsForRole } = require('../constants/adminRoles');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['customer', 'provider', 'admin'], default: 'customer' },
    avatar: { type: String, default: '/images/default-avatar.png' },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      postalCode: { type: String, default: '' },
    },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [80.2707, 13.0827] },
    },
    userCode: { type: String, unique: true, sparse: true, trim: true },
    adminCode: { type: String, unique: true, sparse: true, trim: true },
    adminUsername: { type: String, trim: true, default: '' },
    adminRole: {
      type: String,
      enum: [
        'super_admin',
        'admin',
        'booking_manager',
        'provider_manager',
        'customer_support',
        'finance_manager',
      ],
      default: 'admin',
    },
    department: { type: String, trim: true, default: 'Operations' },
    permissions: [{ type: String, trim: true }],
    isEmailVerified: { type: Boolean, default: false },
    isMobileVerified: { type: Boolean, default: false },
    twoFactorEnabled: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    accountStatus: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
    },
    suspendedReason: { type: String, default: '' },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
    lastLoginIp: { type: String, default: '' },
    passwordChangedAt: { type: Date, default: null },
    failedLoginAttempts: { type: Number, default: 0 },
    loginHistory: [
      {
        ip: { type: String, default: '' },
        device: { type: String, default: '' },
        status: { type: String, enum: ['success', 'failed'], default: 'success' },
        suspicious: { type: Boolean, default: false },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    activeSessions: [
      {
        sessionId: { type: String, default: '' },
        ip: { type: String, default: '' },
        device: { type: String, default: '' },
        createdAt: { type: Date, default: Date.now },
        expiresAt: { type: Date },
      },
    ],
    securityAlerts: [
      {
        title: { type: String, default: '' },
        message: { type: String, default: '' },
        severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'warning' },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    resetPasswordToken: String,
    resetPasswordExpire: Date,
  },
  { timestamps: true }
);

userSchema.index({ location: '2dsphere' });

userSchema.pre('save', async function (next) {
  if (!this.userCode) {
    const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    this.userCode = `USR-${suffix}`;
  }
  if (this.role === 'admin') {
    if (!this.adminCode) {
      const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
      this.adminCode = `ADM-${suffix}`;
    }
    if (!this.adminUsername) {
      this.adminUsername = this.email ? this.email.split('@')[0] : this.adminCode.toLowerCase();
    }
    if (!this.permissions || this.permissions.length === 0) {
      this.permissions = getDefaultPermissionsForRole(this.adminRole || 'admin');
    }
  }
  if (this.isModified('accountStatus')) {
    this.isActive = this.accountStatus === 'active';
  } else if (this.isModified('isActive') && !this.isActive && this.accountStatus === 'active') {
    this.accountStatus = 'suspended';
  } else if (this.isModified('isActive') && this.isActive && this.accountStatus !== 'active') {
    this.accountStatus = 'active';
  }
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  if (!this.isNew) {
    this.passwordChangedAt = new Date();
  }
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.getResetPasswordToken = function () {
  const rawToken = crypto.randomBytes(24).toString('hex');
  this.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  this.resetPasswordExpire = Date.now() + 30 * 60 * 1000;
  return rawToken;
};

module.exports = mongoose.model('User', userSchema);
