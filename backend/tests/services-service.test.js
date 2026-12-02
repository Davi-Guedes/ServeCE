process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const servicesRepository = require('../src/services/services.repository');
const servicesService = require('../src/services/services.service');

test('service creation rejects providers without a contact phone', async (t) => {
  let created = false;
  t.mock.method(servicesRepository, 'findProfileByOwnerId', async () => ({ id: 4, status: 'ativo' }));
  t.mock.method(servicesRepository, 'isActiveCategory', async () => true);
  t.mock.method(servicesRepository, 'hasPrimaryPhone', async () => false);
  t.mock.method(servicesRepository, 'createForProfile', async () => { created = true; });

  await assert.rejects(
    servicesService.create(7, { nome: 'Instalação elétrica', categoria_id: 2 }),
    (error) => error.status === 409 && error.message.includes('telefone principal'),
  );
  assert.equal(created, false);
});

test('service creation accepts an account primary phone', async (t) => {
  t.mock.method(servicesRepository, 'findProfileByOwnerId', async () => ({ id: 4, status: 'ativo' }));
  t.mock.method(servicesRepository, 'isActiveCategory', async () => true);
  t.mock.method(servicesRepository, 'hasPrimaryPhone', async () => true);
  t.mock.method(servicesRepository, 'createForProfile', async () => ({ id: 12 }));

  const service = await servicesService.create(7, {
    nome: 'Instalação elétrica',
    categoria_id: 2,
  });

  assert.deepEqual(service, { id: 12 });
});

test('service creation accepts an owned service-specific phone', async (t) => {
  t.mock.method(servicesRepository, 'findProfileByOwnerId', async () => ({ id: 4, status: 'ativo' }));
  t.mock.method(servicesRepository, 'isActiveCategory', async () => true);
  t.mock.method(servicesRepository, 'phoneBelongsToOwner', async (phoneId, userId) => (
    phoneId === 8 && userId === 7
  ));
  t.mock.method(servicesRepository, 'createForProfile', async () => ({ id: 12 }));

  const service = await servicesService.create(7, {
    nome: 'Instalação elétrica',
    categoria_id: 2,
    telefone_id: 8,
  });

  assert.deepEqual(service, { id: 12 });
});

test('service reactivation rejects providers without a contact phone', async (t) => {
  let updated = false;
  t.mock.method(servicesRepository, 'findOwnedById', async () => ({
    id: 12,
    status: 'pausado',
    categoria: { id: 2 },
  }));
  t.mock.method(servicesRepository, 'hasContactPhoneForService', async () => false);
  t.mock.method(servicesRepository, 'isActiveCategory', async () => true);
  t.mock.method(servicesRepository, 'findProfileByOwnerId', async () => ({ id: 4, status: 'ativo' }));
  t.mock.method(servicesRepository, 'updateOwned', async () => { updated = true; });

  await assert.rejects(
    servicesService.update(7, 12, { status: 'ativo' }),
    (error) => error.status === 409 && error.message.includes('telefone principal'),
  );
  assert.equal(updated, false);
});
