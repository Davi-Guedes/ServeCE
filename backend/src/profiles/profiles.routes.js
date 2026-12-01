const express = require('express');
const profilesController = require('./profiles.controller');
const requireAuth = require('../common/middlewares/require-auth');
const validateBody = require('../common/middlewares/validate-body');
const {
  createProfileSchema,
  profileIdSchema,
  updateProfileSchema,
} = require('./profiles.schemas');

const router = express.Router();

function validateProfileId(req, res, next) {
  const result = profileIdSchema.safeParse(req.params.profileId);

  if (!result.success) {
    return res.status(400).json({ error: 'Identificador de perfil inválido.' });
  }

  req.profileId = result.data;
  return next();
}

router.post(
  '/',
  requireAuth,
  validateBody(createProfileSchema),
  profilesController.create,
);
router.get('/me', requireAuth, profilesController.getMine);
router.patch(
  '/me',
  requireAuth,
  validateBody(updateProfileSchema),
  profilesController.updateMine,
);
router.get('/:profileId', validateProfileId, profilesController.getPublic);

module.exports = router;
