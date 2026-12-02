process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const contractsController = require('../src/contracts/contracts.controller');
const contractsService = require('../src/contracts/contracts.service');
const contractsRepository = require('../src/contracts/contracts.repository');

test('client history returns only the authenticated client contracts, newest first', async (t) => {
  const rows = [{
    id: '15',
    service_id: '8',
    service_nome: 'Instalação elétrica',
    categoria_nome: 'Eletricista',
    perfil_nome: 'Elétrica Silva',
    cidade: 'Sobral',
    bairro: 'Centro',
    cliente_nome: 'Cliente',
    prestador_nome: 'Prestador',
    data: new Date('2026-11-30T13:45:00.000Z'),
    status: 'atendido',
    cliente_confirmou_em: new Date(),
    prestador_confirmou_em: new Date(),
    review_id: null,
  }];
  let capturedSql;
  let capturedValues;
  t.mock.method(pool, 'execute', async (sql, values) => {
    capturedSql = sql;
    capturedValues = values;
    return [rows];
  });

  const result = await contractsRepository.listForClient(27);

  assert.deepEqual(capturedValues, [27]);
  assert.match(capturedSql, /WHERE ct\.usuario_id = \?/);
  assert.match(capturedSql, /ORDER BY ct\.data DESC, ct\.id DESC/);
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 15);
  assert.equal(result[0].service_id, 8);
  assert.equal(result[0].service_nome, 'Instalação elétrica');
  assert.equal(result[0].categoria_nome, 'Eletricista');
  assert.equal(result[0].perfil_nome, 'Elétrica Silva');
  assert.equal(result[0].status, 'atendido');
  assert.equal(result[0].cliente_confirmou, true);
  assert.equal(result[0].prestador_confirmou, true);
  assert.equal(result[0].avaliada, false);
  assert.equal(Object.hasOwn(result[0], 'telefone'), false);
});

test('client history marks a contract as evaluated when a review exists', async (t) => {
  t.mock.method(pool, 'execute', async () => [[{
    id: '15',
    service_id: '8',
    status: 'atendido',
    cliente_confirmou_em: null,
    prestador_confirmou_em: null,
    review_id: '91',
  }]]);

  const result = await contractsRepository.listForClient(27);

  assert.equal(result[0].avaliada, true);
});

test('client history returns an empty array when the user has no contracts', async (t) => {
  t.mock.method(pool, 'execute', async () => [[]]);

  const result = await contractsRepository.listForClient(999);

  assert.deepEqual(result, []);
});

test('client history controller uses the authenticated user, not a client-supplied id', async (t) => {
  let receivedUserId;
  t.mock.method(contractsService, 'listMine', async (userId) => {
    receivedUserId = userId;
    return [{ id: 15 }];
  });

  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };

  await contractsController.listMine({
    user: { id: 27 },
    body: { usuario_id: 999 },
    query: { usuario_id: 888 },
  }, response);

  assert.equal(receivedUserId, 27);
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.body, { contracts: [{ id: 15 }] });
});
