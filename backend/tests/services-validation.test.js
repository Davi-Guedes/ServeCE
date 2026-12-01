const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createServiceSchema,
  serviceIdSchema,
  serviceSearchSchema,
  updateServiceSchema,
} = require('../src/services/services.schemas');

test('service creation trims fields and defaults the city', () => {
  const result = createServiceSchema.safeParse({
    nome: '  Instalação elétrica  ',
    categoria_id: 2,
    valor_min: 80,
  });

  assert.equal(result.success, true);
  assert.equal(result.data.nome, 'Instalação elétrica');
  assert.equal(result.data.cidade, 'Sobral');
});

test('service creation rejects invalid categories, negative prices, and owner assignment', () => {
  assert.equal(
    createServiceSchema.safeParse({
      nome: 'Instalação elétrica',
      categoria_id: 0,
    }).success,
    false,
  );
  assert.equal(
    createServiceSchema.safeParse({
      nome: 'Instalação elétrica',
      categoria_id: 2,
      valor_min: -1,
    }).success,
    false,
  );
  assert.equal(
    createServiceSchema.safeParse({
      nome: 'Instalação elétrica',
      categoria_id: 2,
      valor_min: 80.123,
    }).success,
    false,
  );
  assert.equal(
    createServiceSchema.safeParse({
      nome: 'Instalação elétrica',
      categoria_id: 2,
      perfil_id: 12,
    }).success,
    false,
  );
});

test('service update requires editable fields and only permits active or paused states', () => {
  assert.equal(updateServiceSchema.safeParse({}).success, false);
  assert.equal(updateServiceSchema.safeParse({ status: 'removido' }).success, false);
  assert.equal(updateServiceSchema.safeParse({ status: 'pausado' }).success, true);
});

test('service search validates category ids and rejects unknown filters', () => {
  assert.equal(serviceSearchSchema.safeParse({ categoria_id: '3', cidade: 'Sobral' }).success, true);
  assert.equal(serviceSearchSchema.safeParse({ categoria_id: '0' }).success, false);
  assert.equal(serviceSearchSchema.safeParse({ status: 'pausado' }).success, false);
  assert.equal(serviceIdSchema.safeParse('0').success, false);
});

test('service search accepts the catalog sort options only', () => {
  for (const ordem of ['recentes', 'menor-preco', 'maior-preco', 'avaliacao']) {
    assert.equal(serviceSearchSchema.safeParse({ ordem }).success, true);
  }
  assert.equal(serviceSearchSchema.safeParse({ ordem: 'desconhecida' }).success, false);
});
