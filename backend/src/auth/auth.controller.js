const authService = require('./auth.service');

const COOKIE_NAME = 'servece_token';
const COOKIE_MAX_AGE_MS = authService.TOKEN_LIFETIME_SECONDS * 1000;

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
  };
}

function attachTokenCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

async function register(req, res) {
  const result = await authService.register(req.validatedBody);
  attachTokenCookie(res, result.token);
  return res.status(201).json({ user: result.user });
}

async function login(req, res) {
  const result = await authService.login(req.validatedBody);
  attachTokenCookie(res, result.token);
  return res.status(200).json({ user: result.user });
}

function logout(req, res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
  return res.status(204).end();
}

function me(req, res) {
  return res.status(200).json({ user: req.user });
}

module.exports = { login, logout, me, register };
