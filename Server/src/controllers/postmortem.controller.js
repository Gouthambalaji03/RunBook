const mongoose = require('mongoose');
const Postmortem = require('../models/Postmortem');
const Runbook = require('../models/Runbook');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const getPostmortems = asyncHandler(async (req, res) => {
  const postmortems = await Postmortem.find()
    .populate('runbookId', 'title service severity')
    .populate('createdBy', 'name')
    .sort({ incidentDate: -1 });

  return res.status(200).json({
    success: true,
    data: postmortems,
  });
});

async function resolveRunbookId(runbookId) {
  if (typeof runbookId !== 'string' || runbookId.trim() === '') return null;
  const trimmedId = runbookId.trim();
  if (!mongoose.Types.ObjectId.isValid(trimmedId)) {
    throw new AppError('Invalid runbook ID', 400);
  }
  if (!(await Runbook.exists({ _id: trimmedId }))) {
    throw new AppError('Linked runbook not found', 404);
  }
  return trimmedId;
}

function buildFields(body) {
  return {
    title: body.title,
    incidentDate: new Date(body.incidentDate),
    rootCause: body.rootCause,
    resolutionSummary: body.resolutionSummary,
    actionItems: (body.actionItems || []).map((i) => i.trim()).filter(Boolean),
  };
}

async function populateAll(postmortem) {
  await postmortem.populate('runbookId', 'title service severity');
  await postmortem.populate('createdBy', 'name');
  return postmortem;
}

// Only the author or an admin may change or remove a postmortem.
async function findOwned(req) {
  const postmortem = await Postmortem.findById(req.params.id);
  if (!postmortem) throw new AppError('Postmortem not found', 404);
  const isOwner = postmortem.createdBy.toString() === req.user.id;
  if (!isOwner && req.user.role !== 'admin') {
    throw new AppError('You can only modify your own postmortems', 403);
  }
  return postmortem;
}

const createPostmortem = asyncHandler(async (req, res) => {
  const postmortem = await Postmortem.create({
    ...buildFields(req.body),
    runbookId: await resolveRunbookId(req.body.runbookId),
    createdBy: req.user.id,
  });
  await populateAll(postmortem);

  return res.status(201).json({
    success: true,
    data: postmortem,
    message: 'Postmortem created successfully',
  });
});

const updatePostmortem = asyncHandler(async (req, res) => {
  const postmortem = await findOwned(req);
  Object.assign(postmortem, buildFields(req.body), {
    runbookId: await resolveRunbookId(req.body.runbookId),
  });
  await postmortem.save();
  await populateAll(postmortem);

  return res.status(200).json({
    success: true,
    data: postmortem,
    message: 'Postmortem updated successfully',
  });
});

const deletePostmortem = asyncHandler(async (req, res) => {
  const postmortem = await findOwned(req);
  await postmortem.deleteOne();

  return res.status(200).json({
    success: true,
    data: { message: 'Postmortem deleted successfully' },
    message: 'Postmortem deleted successfully',
  });
});

module.exports = {
  getPostmortems,
  createPostmortem,
  updatePostmortem,
  deletePostmortem,
};
