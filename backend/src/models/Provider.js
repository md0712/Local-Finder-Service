const mongoose = require('mongoose');

const workingHoursSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      required: true,
    },
    isOpen: { type: Boolean, default: true },
    startTime: { type: String, default: '09:00' },
    endTime: { type: String, default: '19:00' },
  },
  { _id: false }
);

const providerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    categories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
    ],
    skills: [{ type: String, trim: true }],
    experienceYears: {
      type: Number,
      min: 0,
      max: 60,
      default: 0,
    },
    hourlyRate: {
      type: Number,
      min: 0,
      default: 300,
    },
    serviceRadiusKm: {
      type: Number,
      min: 1,
      max: 100,
      default: 15,
    },
    address: {
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
      formattedAddress: { type: String, trim: true, default: '' },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        default: [77.5946, 12.9716],
      },
    },
    documents: [
      {
        title: { type: String, required: true },
        url: { type: String, required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended'],
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    workingHours: {
      type: [workingHoursSchema],
      default: [
        { day: 'Monday', isOpen: true, startTime: '09:00', endTime: '19:00' },
        { day: 'Tuesday', isOpen: true, startTime: '09:00', endTime: '19:00' },
        { day: 'Wednesday', isOpen: true, startTime: '09:00', endTime: '19:00' },
        { day: 'Thursday', isOpen: true, startTime: '09:00', endTime: '19:00' },
        { day: 'Friday', isOpen: true, startTime: '09:00', endTime: '19:00' },
        { day: 'Saturday', isOpen: true, startTime: '09:00', endTime: '17:00' },
        { day: 'Sunday', isOpen: false, startTime: '10:00', endTime: '14:00' },
      ],
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    completedBookings: {
      type: Number,
      default: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

providerSchema.index({ location: '2dsphere' });
providerSchema.index({ verificationStatus: 1, isAvailable: 1 });
providerSchema.index({ rating: -1 });

module.exports = mongoose.model('Provider', providerSchema);
