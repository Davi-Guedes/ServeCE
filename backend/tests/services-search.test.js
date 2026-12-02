// Testa a busca sem exigir uma instância local do MySQL.
process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const servicesRepository = require('../src/services/services.repository');

test('busca textual procura no nome e na descrição e preserva os filtros da página', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });

    if (sql.includes('SELECT COUNT(*) AS total')) {
      return [[{ total: 14 }]];
    }

    return [[{
      id: '8',
      perfil_id: '3',
      categoria_id: '1',
      nome: 'Instalação de tomadas',
      descricao: 'Instalação elétrica residencial',
      valor_min: '90.00',
      bairro: 'Centro',
      cidade: 'Sobral',
      status: 'ativo',
      criado_em: '2026-12-01T10:00:00.000Z',
      categoria_nome: 'Eletricista',
      nome_perfil: 'Eletricista do Centro',
      telefone: null,
      media_avaliacao: null,
    }]];
  });

  const result = await servicesRepository.listPublic({
    q: 'instalação',
    page: 2,
    limit: 5,
  });

  for (const call of calls) {
    assert.match(call.sql, /s\.nome LIKE \?/);
    assert.match(call.sql, /s\.descricao LIKE \?/);
    assert.match(call.sql, /p\.nome_perfil LIKE \?/);
    assert.match(call.sql, /c\.nome LIKE \?/);
    assert.ok(call.sql.includes('t_service.id = s.telefone_id'));
    assert.ok(call.sql.includes('t_primary.principal = TRUE'));
    assert.deepEqual(call.values.slice(0, 4), Array(4).fill('%instalação%'));
  }

  assert.match(calls[1].sql, /a\.moderacao IN \('publicada', 'comentario_oculto'\)/);
  assert.deepEqual(calls[1].values, ['%instalação%', '%instalação%', '%instalação%', '%instalação%', 5, 5]);
  assert.equal(result.services[0].nome, 'Instalação de tomadas');
  assert.deepEqual(result.pagination, {
    page: 2,
    limit: 5,
    total: 14,
    total_pages: 3,
  });
});

test('busca textual trata caracteres curinga como parte do termo informado', async (t) => {
  let valuesSeen;
  t.mock.method(pool, 'execute', async (sql, values) => {
    valuesSeen = values;
    if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 0 }]];
    return [[]];
  });

  await servicesRepository.listPublic({
    q: 'reparo 100%_',
    page: 1,
    limit: 12,
  });

  assert.equal(valuesSeen[0], valuesSeen[1]);
  assert.equal(valuesSeen[0], valuesSeen[2]);
  assert.equal(valuesSeen[0], valuesSeen[3]);
  assert.equal(valuesSeen[0], '%reparo 100\\%\\_%');
});
