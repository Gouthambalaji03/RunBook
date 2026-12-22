const Runbook = require('../models/Runbook');
const Postmortem = require('../models/Postmortem');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const getRunbooks = asyncHandler(async (req, res) => {
  const { service, severity, q } = req.query;
  const filter = {};

  if (typeof service === 'string' && service.trim()) {
    filter.service = service.trim().toLowerCase();
  }

  if (typeof severity === 'string' && severity.trim()) {
    filter.severity = severity.trim().toUpperCase();
  }

  if (typeof q === 'string' && q.trim()) {
    const safeRegex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [
      { title: safeRegex },
      { errorType: safeRegex },
      { service: safeRegex },
    ];
  }

  const [runbooks, services] = await Promise.all([
    Runbook.find(filter)
      .select('-previousVersions')
      .populate('createdBy', 'name email')
      .sort({ isVerified: -1, updatedAt: -1 }),
    Runbook.distinct('service'),
  ]);

  services.sort((a, b) => a.localeCompare(b));

  return res.status(200).json({
    success: true,
    data: {
      runbooks,
      services,
    },
  });
});

const getRunbookById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const runbook = await Runbook.findById(id)
    .populate('createdBy', 'name email')
    .populate('previousVersions.updatedBy', 'name');

  if (!runbook) {
    throw new AppError('Runbook not found', 404);
  }

  const linkedPostmortems = await Postmortem.find({ runbookId: id })
    .populate('createdBy', 'name')
    .sort({ incidentDate: -1 });

  return res.status(200).json({
    success: true,
    data: {
      runbook,
      linkedPostmortems,
    },
  });
});

const createRunbook = asyncHandler(async (req, res) => {
  const { title, service, severity, errorType, content } = req.body;

  const runbook = await Runbook.create({
    title,
    service,
    severity,
    errorType,
    content,
    isVerified: false,
    version: 1,
    previousVersions: [],
    createdBy: req.user.id,
  });

  await runbook.populate('createdBy', 'name email');

  return res.status(201).json({
    success: true,
    data: runbook,
    message: 'Runbook created successfully',
  });
});

const updateRunbook = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, service, severity, errorType, content } = req.body;

  const runbook = await Runbook.findById(id);
  if (!runbook) {
    throw new AppError('Runbook not found', 404);
  }

  if (content !== runbook.content) {
    runbook.previousVersions.push({
      version: runbook.version,
      content: runbook.content,
      updatedBy: req.user.id,
      updatedAt: new Date(),
    });
    runbook.version += 1;
    runbook.isVerified = false;
  }

  runbook.title = title;
  runbook.service = service;
  runbook.severity = severity;
  runbook.errorType = errorType;
  runbook.content = content;

  await runbook.save();
  await runbook.populate('createdBy', 'name email');
  await runbook.populate('previousVersions.updatedBy', 'name');

  return res.status(200).json({
    success: true,
    data: runbook,
    message: 'Runbook updated successfully',
  });
});

const toggleVerifyRunbook = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const runbook = await Runbook.findById(id);
  if (!runbook) {
    throw new AppError('Runbook not found', 404);
  }

  runbook.isVerified = !runbook.isVerified;
  await runbook.save();
  await runbook.populate('createdBy', 'name email');
  await runbook.populate('previousVersions.updatedBy', 'name');

  return res.status(200).json({
    success: true,
    data: runbook,
    message: runbook.isVerified
      ? 'Runbook marked as verified'
      : 'Runbook verification removed',
  });
});

const deleteRunbook = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const runbook = await Runbook.findByIdAndDelete(id);
  if (!runbook) {
    throw new AppError('Runbook not found', 404);
  }

  await Postmortem.updateMany({ runbookId: id }, { $set: { runbookId: null } });

  return res.status(200).json({
    success: true,
    data: { message: 'Runbook deleted successfully' },
    message: 'Runbook deleted successfully',
  });
});

module.exports = {
  getRunbooks,
  getRunbookById,
  createRunbook,
  updateRunbook,
  toggleVerifyRunbook,
  deleteRunbook,
};
