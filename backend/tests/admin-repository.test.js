process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const adminRepository = require('../src/admin/admin.repository');

test('admin user search escapes LIKE wildcards and returns only public account fields', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });
    if (sql.includes('COUNT(*) AS total')) return [[{ total: 11 }]];
    return [[{
      id: '9',
      nome: 'Pessoa Exemplo',
      email: 'pessoa@example.test',
      is_admin: 0,
      ativo: 1,
      criado_em: '2026-12-01T10:00:00.000Z',
      possui_perfil_profissional: 1,
    }]];
  });

  const result = await adminRepository.listUsers({
    q: '50%_',
    status: 'ativo',
    page: 2,
    limit: 10,
  });

  assert.deepEqual(calls[0].values, ['%50\\%\\_%', '%50\\%\\_%']);
  assert.match(calls[0].sql, /u\.ativo = TRUE/);
  assert.doesNotMatch(calls[1].sql, /senha_hash/);
  assert.deepEqual(calls[1].values, ['%50\\%\\_%', '%50\\%\\_%', 10, 10]);
  assert.equal(result.rows[0].id, 9);
  assert.equal(result.rows[0].ativo, true);
  assert.deepEqual(result.pagination, { page: 2, limit: 10, total: 11, total_pages: 2 });
});

test('admin service search scopes the result status and paginates safely', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });
    if (sql.includes('COUNT(*) AS total')) return [[{ total: 1 }]];
    return [[{
      id: '4',
      nome: 'Serviço de teste',
      status: 'pausado',
      cidade: 'Sobral',
      bairro: 'Centro',
      criado_em: '2026-12-01T10:00:00.000Z',
      categoria_id: '2',
      categoria_nome: 'Eletricista',
      perfil_id: '3',
      nome_perfil: 'Eletricista Centro',
      prestador_id: '8',
      prestador_nome: 'Profissional',
    }]];
  });

  const result = await adminRepository.listServices({
    q: 'Eletricista',
    status: 'pausado',
    page: 1,
    limit: 12,
  });

  assert.match(calls[0].sql, /s\.status = \?/);
  assert.deepEqual(calls[0].values, ['pausado', '%Eletricista%', '%Eletricista%', '%Eletricista%']);
  assert.deepEqual(calls[1].values, ['pausado', '%Eletricista%', '%Eletricista%', '%Eletricista%', 12, 0]);
  assert.equal(result.rows[0].prestador.nome, 'Profissional');
  assert.equal(result.rows[0].categoria.nome, 'Eletricista');
});

test('admin metrics average only published reviews', async (t) => {
  const statements = [];
  t.mock.method(pool, 'execute', async (sql) => {
    statements.push(sql);
    if (sql.includes('FROM usuarios')) return [[{ total: 3, ativos: 2, bloqueados: 1 }]];
    if (sql.includes('FROM categorias')) return [[{ total: 4, ativas: 3 }]];
    if (sql.includes('FROM servicos')) return [[{ total: 5, ativos: 2, pausados: 2, removidos: 1 }]];
    return [[{ total_publicadas: 2, media: '4.5000' }]];
  });

  const metrics = await adminRepository.getMetrics();

  assert.match(statements[3], /moderacao = 'publicada'/);
  assert.equal(metrics.usuarios.bloqueados, 1);
  assert.equal(metrics.servicos.removidos, 1);
  assert.equal(metrics.avaliacoes.media, 4.5);
});

test('admin user status update cannot modify administrator accounts', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });
    return [[{ id: 2, nome: 'Admin', email: 'admin@example.test', is_admin: 1, ativo: 1 }]];
  });

  await adminRepository.updateUserStatus(2, false);

  assert.match(calls[0].sql, /is_admin = FALSE/);
  assert.deepEqual(calls[0].values, [false, 2]);
});
