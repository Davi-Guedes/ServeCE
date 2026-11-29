const jwt = require('jsonwebtoken');
const AppError = require('../errors/app-error');
const { getJwtSecret } = require('../../config/env');
const authRepository = require('../../auth/auth.repository');

async function requireAuth(req, res, next) {
  const token = req.cookies?.servece_token;

  if (!token) {
    return res.status(401).json({ error: 'Autenticação necessária.' });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, getJwtSecret(), {
      algorithms: ['HS256'],
      issuer: 'servece-api',
      audience: 'servece-web',
    });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
    }

    return next(error);
  }

  const userId = Number(decoded.sub);
  if (!Number.isSafeInteger(userId) || userId < 1) {
    return res.status(401).json({ error: 'Sessão inválida ou expirada.' });
  }

  const user = await authRepository.findActiveUserById(userId);
  if (!user) {
    return next(new AppError(401, 'Sessão inválida ou expirada.'));
  }

  req.user = user;
  return next();
}

module.exports = requireAuth;
