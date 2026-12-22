const mongoose = require('mongoose');

const postmortemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    incidentDate: {
      type: Date,
      required: true,
    },
    rootCause: {
      type: String,
      required: true,
      trim: true,
    },
    resolutionSummary: {
      type: String,
      required: true,
      trim: true,
    },
    actionItems: {
      type: [String],
      default: [],
    },
    runbookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Runbook',
      default: null,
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

postmortemSchema.index({ runbookId: 1 });

module.exports = mongoose.model('Postmortem', postmortemSchema);
