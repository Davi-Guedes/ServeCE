const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('./auth.controller');
const validateBody = require('../common/middlewares/validate-body');
const requireAuth = require('../common/middlewares/require-auth');
const { registerSchema, loginSchema } = require('./auth.schemas');

const router = express.Router();
const registerRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de cadastro. Tente novamente mais tarde.' },
});
const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Muitas tentativas de login. Tente novamente mais tarde.' },
});

router.post('/register', registerRateLimit, validateBody(registerSchema), authController.register);
router.post('/login', loginRateLimit, validateBody(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);

module.exports = router;
