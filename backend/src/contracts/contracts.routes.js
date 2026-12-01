const express = require('express');
const contractsController = require('./contracts.controller');
const { createContractSchema } = require('./contracts.schemas');
const requireAuth = require('../common/middlewares/require-auth');
const validateBody = require('../common/middlewares/validate-body');

const router = express.Router();

router.post(
  '/',
  requireAuth,
  validateBody(createContractSchema),
  contractsController.create,
);

module.exports = router;
