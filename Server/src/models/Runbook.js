const mongoose = require('mongoose');

const previousVersionSchema = new mongoose.Schema(
  {
    version: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const runbookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    service: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    severity: {
      type: String,
      enum: ['P1', 'P2', 'P3', 'P4'],
      required: true,
    },
    errorType: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    version: {
      type: Number,
      default: 1,
    },
    previousVersions: {
      type: [previousVersionSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

runbookSchema.index({ service: 1, severity: 1 });

module.exports = mongoose.model('Runbook', runbookSchema);
