const path = require('node:path');
const dotenv = require('dotenv');

function loadEnv() {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET deve conter pelo menos 32 bytes.');
  }

  return secret;
}

module.exports = { loadEnv, getJwtSecret };
