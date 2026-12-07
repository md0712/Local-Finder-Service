const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      maxlength: 1500,
    },
    price: {
      type: Number,
      required: [true, 'Service price is required'],
      min: [0, 'Price must be non-negative'],
    },
    priceType: {
      type: String,
      enum: ['fixed', 'hourly', 'starting_at'],
      default: 'fixed',
    },
    durationMinutes: {
      type: Number,
      min: 15,
      default: 60,
    },
    images: [{ type: String }],
    tags: [{ type: String, trim: true }],
    isActive: {
      type: Boolean,
      default: true,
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
  },
  { timestamps: true }
);

serviceSchema.index({ title: 'text', description: 'text', tags: 'text' });
serviceSchema.index({ category: 1, price: 1, isActive: 1 });
serviceSchema.index({ provider: 1, isActive: 1 });

module.exports = mongoose.model('Service', serviceSchema);
