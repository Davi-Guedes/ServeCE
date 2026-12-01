const express = require('express');
const servicesController = require('./services.controller');
const servicesSchemas = require('./services.schemas');
const AppError = require('../common/errors/app-error');
const requireAuth = require('../common/middlewares/require-auth');
const validateBody = require('../common/middlewares/validate-body');

const router = express.Router();

function validateServiceId(req, res, next) {
  const result = servicesSchemas.serviceIdSchema.safeParse(req.params.serviceId);

  if (!result.success) {
    return res.status(400).json({ error: 'Identificador de serviço inválido.' });
  }

  req.serviceId = result.data;
  return next();
}

function validateSearchQuery(req, res, next) {
  const result = servicesSchemas.serviceSearchSchema.safeParse(req.query);

  if (!result.success) {
    return next(
      new AppError(
        400,
        `Parâmetros de busca inválidos: ${result.error.issues
          .map((issue) => issue.message)
          .join(' ')}`,
      ),
    );
  }

  req.validatedQuery = result.data;
  return next();
}

router.get('/', validateSearchQuery, servicesController.listPublic);
router.get('/me', requireAuth, servicesController.listMine);
router.post(
  '/',
  requireAuth,
  validateBody(servicesSchemas.createServiceSchema),
  servicesController.create,
);
router.patch(
  '/:serviceId',
  requireAuth,
  validateServiceId,
  validateBody(servicesSchemas.updateServiceSchema),
  servicesController.update,
);
router.delete('/:serviceId', requireAuth, validateServiceId, servicesController.remove);

module.exports = router;
