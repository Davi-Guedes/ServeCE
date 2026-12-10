process.env.JWT_SECRET ||= 'servece-test-secret-com-mais-de-32-bytes';
process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const authRepository = require('../src/auth/auth.repository');
const { DUMMY_PASSWORD_HASH } = require('../src/auth/password');
const authService = require('../src/auth/auth.service');

const PASSWORD = 'SenhaForte123!';
const PASSWORD_HASH = bcrypt.hashSync(PASSWORD, 4);

function publicUser(overrides = {}) {
  return {
    id: 42,
    nome: 'Matheus',
    email: 'matheus@example.com',
    telefone: '88999990000',
    role: 'user',
    ...overrides,
  };
}

function tokenPayload(token) {
  return jwt.decode(token);
}

test('register hashes the password, creates the account and returns its public user', async (t) => {
  let createdData;
  t.mock.method(authRepository, 'createUser', async (data) => {
    createdData = data;
    return 42;
  });
  t.mock.method(authRepository, 'findActiveUserById', async () => publicUser());

  const result = await authService.register({
    nome: 'Matheus',
    email: 'matheus@example.com',
    senha: PASSWORD,
  });

  assert.equal(createdData.nome, 'Matheus');
  assert.equal(createdData.email, 'matheus@example.com');
  assert.notEqual(createdData.passwordHash, PASSWORD);
  assert.equal(await bcrypt.compare(PASSWORD, createdData.passwordHash), true);
  assert.deepEqual(result.user, publicUser());
  assert.equal(tokenPayload(result.token).sub, '42');
});

test('register does not return a session when the created account cannot be reloaded', async (t) => {
  t.mock.method(authRepository, 'createUser', async () => 43);
  t.mock.method(authRepository, 'findActiveUserById', async () => null);

  await assert.rejects(
    authService.register({ nome: 'Ana', email: 'ana@example.com', senha: PASSWORD }),
    /A conta foi criada, mas não pôde ser carregada\./,
  );
});

test('register propagates repository errors and does not query the new user', async (t) => {
  const repositoryError = new Error('Falha ao inserir usuário');
  t.mock.method(authRepository, 'createUser', async () => {
    throw repositoryError;
  });
  const findUser = t.mock.method(authRepository, 'findActiveUserById', async () => publicUser());

  await assert.rejects(
    authService.register({ nome: 'Ana', email: 'ana@example.com', senha: PASSWORD }),
    (error) => error === repositoryError,
  );
  assert.equal(findUser.mock.callCount(), 0);
});

test('login accepts active account with correct password and returns a signed token', async (t) => {
  t.mock.method(authRepository, 'findByEmail', async () => ({
    id: 42,
    senha_hash: PASSWORD_HASH,
    ativo: 1,
  }));
  t.mock.method(authRepository, 'findActiveUserById', async () => publicUser());

  const result = await authService.login({
    email: 'matheus@example.com',
    senha: PASSWORD,
  });

  assert.deepEqual(result.user, publicUser());
  const payload = tokenPayload(result.token);
  assert.equal(payload.sub, '42');
  assert.equal(payload.iss, 'servece-api');
  assert.equal(payload.aud, 'servece-web');
  assert.ok(payload.exp > payload.iat);
});

test('login rejects an email that does not exist with the standard unauthorized error', async (t) => {
  t.mock.method(authRepository, 'findByEmail', async () => null);

  await assert.rejects(
    authService.login({ email: 'inexistente@example.com', senha: PASSWORD }),
    (error) => error.status === 401 && error.message === 'E-mail ou senha inválidos.',
  );
});

test('login rejects an inactive account even when its password is correct', async (t) => {
  t.mock.method(authRepository, 'findByEmail', async () => ({
    id: 44,
    senha_hash: PASSWORD_HASH,
    ativo: 0,
  }));
  const findActiveUser = t.mock.method(authRepository, 'findActiveUserById', async () => publicUser());

  await assert.rejects(
    authService.login({ email: 'bloqueado@example.com', senha: PASSWORD }),
    (error) => error.status === 401,
  );
  assert.equal(findActiveUser.mock.callCount(), 0);
});

test('login rejects a wrong password for an existing active account', async (t) => {
  t.mock.method(authRepository, 'findByEmail', async () => ({
    id: 45,
    senha_hash: PASSWORD_HASH,
    ativo: 1,
  }));
  const findActiveUser = t.mock.method(authRepository, 'findActiveUserById', async () => publicUser());

  await assert.rejects(
    authService.login({ email: 'matheus@example.com', senha: 'senha-errada' }),
    (error) => error.status === 401,
  );
  assert.equal(findActiveUser.mock.callCount(), 0);
});

test('login performs a password comparison against the dummy hash for an unknown account', async (t) => {
  t.mock.method(authRepository, 'findByEmail', async () => null);
  let comparedHash;
  t.mock.method(bcrypt, 'compare', async (_password, hash) => {
    comparedHash = hash;
    return false;
  });

  await assert.rejects(
    authService.login({ email: 'naoexiste@example.com', senha: PASSWORD }),
    (error) => error.status === 401,
  );
  assert.equal(comparedHash, DUMMY_PASSWORD_HASH);
});

test('login rejects when the account disappears or becomes inactive before it is loaded', async (t) => {
  t.mock.method(authRepository, 'findByEmail', async () => ({
    id: 46,
    senha_hash: PASSWORD_HASH,
    ativo: 1,
  }));
  t.mock.method(authRepository, 'findActiveUserById', async () => null);

  await assert.rejects(
    authService.login({ email: 'matheus@example.com', senha: PASSWORD }),
    (error) => error.status === 401 && error.message === 'E-mail ou senha inválidos.',
  );
});

test('login propagates unexpected repository failures instead of converting them to invalid credentials', async (t) => {
  const repositoryError = new Error('Banco de dados indisponível');
  t.mock.method(authRepository, 'findByEmail', async () => {
    throw repositoryError;
  });

  await assert.rejects(
    authService.login({ email: 'matheus@example.com', senha: PASSWORD }),
    (error) => error === repositoryError,
  );
});
