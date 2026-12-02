// No database connection is needed: the repository's pool is mocked in each test.
process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const servicesRepository = require('../src/services/services.repository');

test('public service listing applies the same filters to count and page queries', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });
    if (sql.includes('SELECT COUNT(*) AS total')) {
      return [[{ total: 13 }]];
    }

    return [[{
      id: '21',
      perfil_id: '4',
      categoria_id: '2',
      nome: 'Instalação elétrica',
      descricao: 'Serviço residencial',
      valor_min: '80.00',
      bairro: 'Centro',
      cidade: 'Sobral',
      status: 'ativo',
      criado_em: '2026-12-01T10:00:00.000Z',
      categoria_nome: 'Eletricista',
      nome_perfil: 'Eletricista do Centro',
      telefone: '88999990000',
      media_avaliacao: '4.56',
    }]];
  });

  const result = await servicesRepository.listPublic({
    q: 'eletricista',
    categoria_id: 2,
    cidade: 'Sobral',
    bairro: 'Centro',
    ordem: 'menor-preco',
    page: 2,
    limit: 5,
  });

  const filterValues = [2, 'Sobral', 'Centro', '%eletricista%', '%eletricista%', '%eletricista%', '%eletricista%'];

  assert.equal(calls.length, 2);
  assert.ok(calls[0].sql.includes('SELECT COUNT(*) AS total'));
  assert.ok(calls[0].sql.includes('s.categoria_id = ?'));
  assert.ok(calls[0].sql.includes('s.cidade = ?'));
  assert.ok(calls[0].sql.includes('s.bairro = ?'));
  assert.ok(calls[0].sql.includes('s.nome LIKE ?'));
  assert.ok(calls[0].sql.includes('t_primary.principal = TRUE'));
  assert.deepEqual(calls[0].values, filterValues);

  assert.ok(calls[1].sql.includes('ORDER BY s.valor_min IS NULL, s.valor_min ASC'));
  assert.ok(calls[1].sql.includes('t_primary.principal = TRUE'));
  assert.ok(calls[1].sql.includes('LIMIT ? OFFSET ?'));
  assert.deepEqual(calls[1].values, [...filterValues, 5, 5]);

  assert.equal(result.services.length, 1);
  assert.equal(result.services[0].id, 21);
  assert.equal(result.services[0].media_avaliacao, 4.6);
  assert.ok(calls[1].sql.includes("WHERE a.moderacao IN ('publicada', 'comentario_oculto')"));
  assert.deepEqual(result.pagination, {
    page: 2,
    limit: 5,
    total: 13,
    total_pages: 3,
  });
});

test('public service listing returns an empty result set with zero pages', async (t) => {
  t.mock.method(pool, 'execute', async (sql) => {
    if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 0 }]];
    return [[]];
  });

  const result = await servicesRepository.listPublic({ page: 8, limit: 12 });

  assert.deepEqual(result.services, []);
  assert.deepEqual(result.pagination, {
    page: 1,
    limit: 12,
    total: 0,
    total_pages: 0,
  });
});

test('public service listing clamps a page beyond the last page', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });
    if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 13 }]];
    return [[]];
  });

  const result = await servicesRepository.listPublic({ page: 99, limit: 5 });

  assert.deepEqual(result.pagination, {
    page: 3,
    limit: 5,
    total: 13,
    total_pages: 3,
  });
  assert.deepEqual(calls[1].values, [5, 10]);
});


test('public service listing applies neighborhood and price filters to count and page queries', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });
    if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 4 }]];
    return [[]];
  });

  const result = await servicesRepository.listPublic({
    categoria_id: 2,
    cidade: 'Sobral',
    bairro: 'Centro',
    preco_min: 50,
    preco_max: 250,
    q: 'eletricista',
    page: 1,
    limit: 12,
  });

  const expectedValues = [
    2,
    'Sobral',
    'Centro',
    50,
    250,
    '%eletricista%',
    '%eletricista%',
    '%eletricista%',
    '%eletricista%',
  ];

  for (const call of calls) {
    assert.ok(call.sql.includes('s.categoria_id = ?'));
    assert.ok(call.sql.includes('s.cidade = ?'));
    assert.ok(call.sql.includes('s.bairro = ?'));
    assert.ok(call.sql.includes('s.valor_min >= ?'));
    assert.ok(call.sql.includes('s.valor_min <= ?'));
    assert.ok(call.sql.includes('s.nome LIKE ?'));
    assert.deepEqual(call.values.slice(0, expectedValues.length), expectedValues);
  }

  assert.deepEqual(calls[1].values, [...expectedValues, 12, 0]);
  assert.deepEqual(result.pagination, {
    page: 1,
    limit: 12,
    total: 4,
    total_pages: 1,
  });
});

test('public service listing supports a one-sided maximum price filter', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });
    if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 2 }]];
    return [[]];
  });

  await servicesRepository.listPublic({ preco_max: 100, page: 1, limit: 12 });

  assert.ok(calls[0].sql.includes('s.valor_min <= ?'));
  assert.ok(!calls[0].sql.includes('s.valor_min >= ?'));
  assert.deepEqual(calls[0].values, [100]);
  assert.deepEqual(calls[1].values, [100, 12, 0]);
});
