const test = require('node:test');
const assert = require('node:assert/strict');
const { registerSchema, loginSchema } = require('../src/auth/auth.schemas');
const { profileUpdateSchema } = require('../src/users/users.schemas');
const { comparePassword, hashPassword } = require('../src/auth/password');
const requireAdmin = require('../src/common/middlewares/require-admin');

test('registration normalizes email and rejects role escalation fields', () => {
  const valid = registerSchema.safeParse({
    nome: '  Ana  ',
    email: ' ANA@EXAMPLE.COM ',
    senha: 'senha-segura-123',
  });

  assert.equal(valid.success, true);
  assert.deepEqual(valid.data, {
    nome: 'Ana',
    email: 'ana@example.com',
    senha: 'senha-segura-123',
  });

  const roleEscalation = registerSchema.safeParse({
    nome: 'Ana',
    email: 'ana@example.com',
    senha: 'senha-segura-123',
    is_admin: true,
  });

  assert.equal(roleEscalation.success, false);
});

test('registration rejects passwords over bcrypt UTF-8 byte limit', () => {
  const result = registerSchema.safeParse({
    nome: 'Ana',
    email: 'ana@example.com',
    senha: 'á'.repeat(37),
  });

  assert.equal(result.success, false);
});

test('profile update accepts personal fields and rejects role changes', () => {
  assert.equal(profileUpdateSchema.safeParse({ telefone: '88999990000' }).success, true);
  assert.equal(profileUpdateSchema.safeParse({ is_admin: true }).success, false);
  assert.equal(profileUpdateSchema.safeParse({}).success, false);
});

test('login rejects an empty password', () => {
  assert.equal(loginSchema.safeParse({ email: 'ana@example.com', senha: '' }).success, false);
});

test('passwords are stored as bcrypt hashes and checked without plaintext comparison', async () => {
  const password = 'senha-de-teste-123';
  const passwordHash = await hashPassword(password);

  assert.notEqual(passwordHash, password);
  assert.match(passwordHash, /^\$2[aby]\$/);
  assert.equal(await comparePassword(password, passwordHash), true);
  assert.equal(await comparePassword('senha-incorreta', passwordHash), false);
});

test('admin middleware denies regular users and allows admins', () => {
  let nextCalled = false;
  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  requireAdmin({ user: { role: 'user' } }, response, () => {
    nextCalled = true;
  });
  assert.equal(response.statusCode, 403);
  assert.equal(nextCalled, false);

  requireAdmin({ user: { role: 'admin' } }, response, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});
