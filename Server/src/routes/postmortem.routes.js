const express = require('express');
const {
  getPostmortems,
  createPostmortem,
  updatePostmortem,
  deletePostmortem,
} = require('../controllers/postmortem.controller');
const { createPostmortemSchema } = require('../validators/postmortem.validator');
const validate = require('../middleware/validate.middleware');
const verifyJWT = require('../middleware/auth.middleware');

const router = express.Router();

router.use(verifyJWT);

router.get('/', getPostmortems);
router.post('/', validate(createPostmortemSchema), createPostmortem);

router.put('/:id', validate(createPostmortemSchema), updatePostmortem);
router.delete('/:id', deletePostmortem);

module.exports = router;
