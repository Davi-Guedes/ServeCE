const jwt = require('jsonwebtoken');
const authRepository = require('./auth.repository');
const AppError = require('../common/errors/app-error');
const { getJwtSecret } = require('../config/env');
const {
  comparePassword,
  DUMMY_PASSWORD_HASH,
  hashPassword,
} = require('./password');

const TOKEN_LIFETIME_SECONDS = 15 * 60;

async function register({ nome, email, senha }) {
  const passwordHash = await hashPassword(senha);
  const userId = await authRepository.createUser({ nome, email, passwordHash });
  const user = await authRepository.findActiveUserById(userId);

  if (!user) {
    throw new Error('A conta foi criada, mas não pôde ser carregada.');
  }

  return { user, token: createToken(user.id) };
}

async function login({ email, senha }) {
  const account = await authRepository.findByEmail(email);
  const passwordHash = account?.senha_hash || DUMMY_PASSWORD_HASH;
  const passwordMatches = await comparePassword(senha, passwordHash);

  if (!account || Number(account.ativo) !== 1 || !passwordMatches) {
    throw new AppError(401, 'E-mail ou senha inválidos.');
  }

  const user = await authRepository.findActiveUserById(Number(account.id));
  if (!user) {
    throw new AppError(401, 'E-mail ou senha inválidos.');
  }

  return { user, token: createToken(user.id) };
}

function createToken(userId) {
  return jwt.sign({}, getJwtSecret(), {
    algorithm: 'HS256',
    subject: String(userId),
    issuer: 'servece-api',
    audience: 'servece-web',
    expiresIn: TOKEN_LIFETIME_SECONDS,
  });
}

module.exports = { login, register, TOKEN_LIFETIME_SECONDS };
