process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const contractsRepository = require('../src/contracts/contracts.repository');

test('client history is scoped to the authenticated user and sorted newest first', async (t) => {
  const rows = [{
    id: '15', service_id: '8', service_nome: 'Instalação elétrica',
    categoria_nome: 'Eletricista', perfil_nome: 'Elétrica Silva',
    cidade: 'Sobral', bairro: 'Centro', cliente_nome: 'Cliente',
    prestador_nome: 'Prestador', data: new Date('2026-11-30T13:45:00.000Z'),
    status: 'atendido', cliente_confirmou_em: new Date(),
    prestador_confirmou_em: new Date(),
  }];
  let sql;
  let values;
  t.mock.method(pool, 'execute', async (query, params) => {
    sql = query;
    values = params;
    return [rows];
  });
  const result = await contractsRepository.listForClient(27);
  assert.deepEqual(values, [27]);
  assert.match(sql, /WHERE ct\.usuario_id = \?/);
  assert.match(sql, /ORDER BY ct\.data DESC, ct\.id DESC/);
  assert.equal(result[0].id, 15);
  assert.equal(result[0].status, 'atendido');
  assert.equal(result[0].cliente_confirmou, true);
  assert.equal(result[0].prestador_confirmou, true);
  assert.equal(Object.hasOwn(result[0], 'telefone'), false);
});

test('client history returns an empty list when there are no contracts', async (t) => {
  t.mock.method(pool, 'execute', async () => [[]]);
  assert.deepEqual(await contractsRepository.listForClient(999), []);
});
