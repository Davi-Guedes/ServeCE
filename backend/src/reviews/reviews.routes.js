const express = require('express');
const reviewsController = require('./reviews.controller');
const { createReviewSchema } = require('./reviews.schemas');
const requireAuth = require('../common/middlewares/require-auth');
const validateBody = require('../common/middlewares/validate-body');

const router = express.Router();

router.post(
  '/',
  requireAuth,
  validateBody(createReviewSchema),
  reviewsController.create,
);

module.exports = router;
