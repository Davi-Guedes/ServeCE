const express = require('express');
const contractsController = require('./contracts.controller');
const {
  confirmConclusionSchema,
  contractIdSchema,
  createContractSchema,
} = require('./contracts.schemas');
const requireAuth = require('../common/middlewares/require-auth');
const validateBody = require('../common/middlewares/validate-body');

const router = express.Router();

function validateContractId(req, res, next) {
  const result = contractIdSchema.safeParse(req.params.contractId);

  if (!result.success) {
    return res.status(400).json({ error: 'Identificador da contratação inválido.' });
  }

  req.contractId = result.data;
  return next();
}

router.get('/me', requireAuth, contractsController.listMine);
router.get('/received', requireAuth, contractsController.listReceived);
router.post(
  '/',
  requireAuth,
  validateBody(createContractSchema),
  contractsController.create,
);
router.patch(
  '/:contractId/confirmation',
  requireAuth,
  validateContractId,
  validateBody(confirmConclusionSchema),
  contractsController.confirmConclusion,
);

module.exports = router;
