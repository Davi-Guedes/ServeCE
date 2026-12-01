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


test('service search applies default pagination values', () => {
  const result = serviceSearchSchema.safeParse({});

  assert.equal(result.success, true);
  assert.equal(result.data.page, 1);
  assert.equal(result.data.limit, 12);
});

test('service search accepts valid pagination values as query strings', () => {
  const result = serviceSearchSchema.safeParse({
    page: '3',
    limit: '25',
    q: 'eletricista',
    categoria_id: '2',
    cidade: 'Sobral',
    bairro: 'Centro',
    ordem: 'menor-preco',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.page, 3);
  assert.equal(result.data.limit, 25);
  assert.equal(result.data.categoria_id, 2);
});

test('service search rejects invalid or excessive pagination values', () => {
  for (const page of ['0', '-1', '1.5', 'abc', '1000001']) {
    assert.equal(serviceSearchSchema.safeParse({ page }).success, false, `page=${page}`);
  }

  for (const limit of ['0', '-1', '1.5', 'abc', '51']) {
    assert.equal(serviceSearchSchema.safeParse({ limit }).success, false, `limit=${limit}`);
  }
});


test('service search trims the text query and rejects empty or oversized terms', () => {
  const valid = serviceSearchSchema.safeParse({ q: '  instalação de tomadas  ' });

  assert.equal(valid.success, true);
  assert.equal(valid.data.q, 'instalação de tomadas');

  assert.equal(serviceSearchSchema.safeParse({ q: '   ' }).success, false);
  assert.equal(serviceSearchSchema.safeParse({ q: 'a'.repeat(121) }).success, false);
});


test('service search accepts valid minimum and maximum price filters', () => {
  const result = serviceSearchSchema.safeParse({
    preco_min: '50',
    preco_max: '250.90',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.preco_min, 50);
  assert.equal(result.data.preco_max, 250.9);

  const leadingZeros = serviceSearchSchema.safeParse({
    preco_min: '00050.00',
  });
  assert.equal(leadingZeros.success, true);
  assert.equal(leadingZeros.data.preco_min, 50);
});

test('service search accepts zero as a price and a single-sided price range', () => {
  const minimumOnly = serviceSearchSchema.safeParse({ preco_min: '0' });
  const maximumOnly = serviceSearchSchema.safeParse({ preco_max: '1000' });

  assert.equal(minimumOnly.success, true);
  assert.equal(minimumOnly.data.preco_min, 0);
  assert.equal(maximumOnly.success, true);
  assert.equal(maximumOnly.data.preco_max, 1000);
});

test('service search rejects malformed, negative, excessive and reversed price ranges', () => {
  for (const preco of ['-1', '1.999', '1,50', 'abc', '100000000']) {
    assert.equal(serviceSearchSchema.safeParse({ preco_min: preco }).success, false, `preco_min=${preco}`);
    assert.equal(serviceSearchSchema.safeParse({ preco_max: preco }).success, false, `preco_max=${preco}`);
  }

  assert.equal(
    serviceSearchSchema.safeParse({ preco_min: '200', preco_max: '100' }).success,
    false,
  );
});
