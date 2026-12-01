const mongoose = require('mongoose');

const pledgeSchema = new mongoose.Schema(
  {
    pledgeCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    pool: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Pool',
      required: true,
    },
    quantityKg: {
      type: Number,
      required: true,
      min: 1,
    },
    harvestDate: {
      type: Date,
      required: true,
    },
    farmLocation: {
      type: String,
      required: true,
    },
    latitude: {
      type: Number,
      default: null,
    },
    longitude: {
      type: Number,
      default: null,
    },
    qualityGrade: {
      type: String,
      required: true,
    },
    notes: {
      type: String,
      default: '',
    },
    grossPayout: {
      type: Number,
      required: true,
    },
    logisticsFee: {
      type: Number,
      required: true,
    },
    netPayout: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['IN_POOLING', 'POOLED', 'COMPLETED', 'BOUGHT'],
      default: 'IN_POOLING',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pledge', pledgeSchema);