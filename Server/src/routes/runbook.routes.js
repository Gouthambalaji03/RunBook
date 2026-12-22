const express = require('express');
const {
  getRunbooks,
  getRunbookById,
  createRunbook,
  updateRunbook,
  toggleVerifyRunbook,
  deleteRunbook,
} = require('../controllers/runbook.controller');
const {
  createRunbookSchema,
  updateRunbookSchema,
} = require('../validators/runbook.validator');
const validate = require('../middleware/validate.middleware');
const verifyJWT = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');

const router = express.Router();

router.use(verifyJWT);

router.get('/', getRunbooks);
router.get('/:id', getRunbookById);
router.post('/', validate(createRunbookSchema), createRunbook);
router.put('/:id', validate(updateRunbookSchema), updateRunbook);
router.patch('/:id/verify', requireRole('admin'), toggleVerifyRunbook);
router.delete('/:id', requireRole('admin'), deleteRunbook);

module.exports = router;
