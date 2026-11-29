const express = require('express');
const usersController = require('./users.controller');
const requireAuth = require('../common/middlewares/require-auth');
const validateBody = require('../common/middlewares/validate-body');
const { profileUpdateSchema } = require('./users.schemas');

const router = express.Router();

router.get('/me', requireAuth, usersController.getMe);
router.patch('/me', requireAuth, validateBody(profileUpdateSchema), usersController.updateMe);

module.exports = router;
