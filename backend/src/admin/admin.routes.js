const express = require('express');
const adminController = require('./admin.controller');
const adminSchemas = require('./admin.schemas');
const AppError = require('../common/errors/app-error');
const requireAuth = require('../common/middlewares/require-auth');
const requireAdmin = require('../common/middlewares/require-admin');
const validateBody = require('../common/middlewares/validate-body');

const router = express.Router();
router.use(requireAuth, requireAdmin);

function validateId(schema, paramName, requestProperty) {
  return (req, res, next) => {
    const result = schema.safeParse(req.params[paramName]);

    if (!result.success) {
      return res.status(400).json({ error: 'Identificador inválido.' });
    }

    req[requestProperty] = result.data;
    return next();
  };
}

function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      return next(
        new AppError(
          400,
          `Parâmetros inválidos: ${result.error.issues.map((issue) => issue.message).join(' ')}`,
        ),
      );
    }

    req.validatedQuery = result.data;
    return next();
  };
}

router.get('/me', adminController.getMe);
router.get('/metrics', adminController.getMetrics);

router.get('/categories', adminController.listCategories);
router.post(
  '/categories',
  validateBody(adminSchemas.createCategorySchema),
  adminController.createCategory,
);
router.patch(
  '/categories/:categoryId',
  validateId(adminSchemas.idSchema, 'categoryId', 'categoryId'),
  validateBody(adminSchemas.updateCategorySchema),
  adminController.updateCategory,
);
router.delete(
  '/categories/:categoryId',
  validateId(adminSchemas.idSchema, 'categoryId', 'categoryId'),
  adminController.deleteCategory,
);

router.get('/users', validateQuery(adminSchemas.usersQuerySchema), adminController.listUsers);
router.patch(
  '/users/:userId/status',
  validateId(adminSchemas.idSchema, 'userId', 'userId'),
  validateBody(adminSchemas.updateUserStatusSchema),
  adminController.updateUserStatus,
);

router.get(
  '/services',
  validateQuery(adminSchemas.servicesQuerySchema),
  adminController.listServices,
);
router.patch(
  '/services/:serviceId/status',
  validateId(adminSchemas.idSchema, 'serviceId', 'serviceId'),
  validateBody(adminSchemas.updateServiceStatusSchema),
  adminController.updateServiceStatus,
);

module.exports = router;
