process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const adminRepository = require('../src/admin/admin.repository');
const adminRoutes = require('../src/admin/admin.routes');
const adminService = require('../src/admin/admin.service');
const {
  createCategorySchema,
  servicesQuerySchema,
  updateCategorySchema,
  updateServiceStatusSchema,
  updateUserStatusSchema,
  usersQuerySchema,
} = require('../src/admin/admin.schemas');

test('all administrative routes are behind authentication and admin authorization', () => {
  assert.equal(adminRoutes.stack[0].handle.name, 'requireAuth');
  assert.equal(adminRoutes.stack[1].handle.name, 'requireAdmin');
});

test('category inputs trim names, reject unknown fields, and require update values', () => {
  const create = createCategorySchema.safeParse({ nome: '  Eletricista  ' });

  assert.equal(create.success, true);
  assert.equal(create.data.nome, 'Eletricista');
  assert.equal(createCategorySchema.safeParse({ nome: ' ' }).success, false);
  assert.equal(createCategorySchema.safeParse({ nome: 'Teste', ativa: true }).success, false);
  assert.equal(updateCategorySchema.safeParse({}).success, false);
  assert.equal(updateCategorySchema.safeParse({ ativa: true }).success, true);
});

test('admin list filters enforce known states and bounded pagination', () => {
  const users = usersQuerySchema.safeParse({ status: 'bloqueado', page: '2', limit: '25' });
  const services = servicesQuerySchema.safeParse({ status: 'removido' });

  assert.equal(users.success, true);
  assert.equal(users.data.page, 2);
  assert.equal(users.data.limit, 25);
  assert.equal(services.success, true);
  assert.equal(usersQuerySchema.safeParse({ status: 'admin' }).success, false);
  assert.equal(servicesQuerySchema.safeParse({ status: 'deleted' }).success, false);
  assert.equal(usersQuerySchema.safeParse({ limit: '51' }).success, false);
});

test('admin moderation accepts only explicit states and boolean account status', () => {
  assert.equal(updateUserStatusSchema.safeParse({ ativo: false }).success, true);
  assert.equal(updateUserStatusSchema.safeParse({ ativo: 'false' }).success, false);
  assert.equal(updateUserStatusSchema.safeParse({ ativo: false, is_admin: true }).success, false);
  assert.equal(updateServiceStatusSchema.safeParse({ status: 'pausado' }).success, true);
  assert.equal(updateServiceStatusSchema.safeParse({ status: 'removido' }).success, true);
  assert.equal(updateServiceStatusSchema.safeParse({ status: 'deletado' }).success, false);
});

test('admin cannot block their own account or another administrator', async (t) => {
  const findUser = t.mock.method(adminRepository, 'findUserById');
  const updateStatus = t.mock.method(adminRepository, 'updateUserStatus');

  await assert.rejects(
    adminService.updateUserStatus(7, 7, false),
    (error) => error.status === 409,
  );
  assert.equal(findUser.mock.callCount(), 0);

  findUser.mock.mockImplementation(async () => ({
    id: 8,
    is_admin: true,
    ativo: true,
  }));
  await assert.rejects(
    adminService.updateUserStatus(7, 8, false),
    (error) => error.status === 409,
  );
  assert.equal(updateStatus.mock.callCount(), 0);
});

test('admin user blocking returns not found for missing accounts', async (t) => {
  t.mock.method(adminRepository, 'findUserById', async () => null);

  await assert.rejects(
    adminService.updateUserStatus(7, 999, false),
    (error) => error.status === 404,
  );
});
