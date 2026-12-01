const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');

const BCRYPT_COST = 12;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  crypto.randomBytes(32).toString('hex'),
  BCRYPT_COST,
);

function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_COST);
}

function comparePassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

module.exports = { comparePassword, DUMMY_PASSWORD_HASH, hashPassword };
