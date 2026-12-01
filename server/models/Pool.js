const mongoose = require('mongoose');

const poolSchema = new mongoose.Schema(
  {
    poolCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    crop: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['Tubers', 'Alliums', 'Vegetables', 'Legumes'],
      default: 'Vegetables',
    },
    hub: {
      type: String,
      required: true,
      trim: true,
    },
    targetKg: {
      type: Number,
      default: 10000,
      min: 1,
    },
    currentKg: {
      type: Number,
      default: 0,
      min: 0,
    },
    unitPriceNum: {
      type: Number,
      required: true,
      min: 0,
    },
    cutoffDate: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['OPEN', 'IN_POOLING', 'POOLED', 'CLOSED', 'COMPLETED'],
      default: 'OPEN',
    },
    grade: {
      type: String,
      default: 'Grade A Standard',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pool', poolSchema);