process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const AppError = require('../src/common/errors/app-error');
const contractsRepository = require('../src/contracts/contracts.repository');

function setupConfirmation(t, { rows, updatedRows, userId = 3, wasAttended = true }) {
  const calls = [];
  let committed = false;
  let rolledBack = false;
  let released = false;
  const connection = {
    async beginTransaction() { calls.push({ action: 'begin' }); },
    async execute(sql, values) {
      calls.push({ action: 'execute', sql, values });
      if (sql.includes('FROM contratacoes ct') && sql.includes('FOR UPDATE')) return [rows];
      if (sql.startsWith('UPDATE contratacoes')) return [{ affectedRows: 1 }];
      if (sql.includes('FROM contratacoes') && sql.includes('LIMIT 1')) return [[updatedRows]];
      throw new Error('Consulta inesperada: ' + sql);
    },
    async commit() { committed = true; },
    async rollback() { rolledBack = true; },
    release() { released = true; },
  };
  t.mock.method(pool, 'getConnection', async () => connection);
  return {
    calls,
    confirm: () => contractsRepository.confirmConclusion(userId, 71, wasAttended),
    get committed() { return committed; },
    get rolledBack() { return rolledBack; },
    get released() { return released; },
  };
}

function activeContract(overrides = {}) {
  return {
    id: '71',
    cliente_id: '3',
    prestador_id: '9',
    status: 'contatado',
    cliente_confirmou_em: null,
    prestador_confirmou_em: null,
    ...overrides,
  };
}

test('client confirmation updates only the client confirmation timestamp', async (t) => {
  const state = setupConfirmation(t, {
    rows: [activeContract()],
    updatedRows: {
      id: '71',
      status: 'contatado',
      cliente_confirmou_em: new Date(),
      prestador_confirmou_em: null,
    },
    userId: 3,
  });

  const result = await state.confirm();
  const update = state.calls.find((call) => call.sql?.startsWith('UPDATE contratacoes'));
  assert.match(update.sql, /conclusao_confirmada_cliente_em/);
  assert.deepEqual(update.values, [71]);
  assert.equal(result.status, 'contatado');
  assert.equal(result.cliente_confirmou, true);
  assert.equal(result.prestador_confirmou, false);
  assert.equal(state.committed, true);
  assert.equal(state.rolledBack, false);
  assert.equal(state.released, true);
});

test('provider confirmation updates only the provider confirmation timestamp', async (t) => {
  const state = setupConfirmation(t, {
    rows: [activeContract()],
    updatedRows: {
      id: '71',
      status: 'contatado',
      cliente_confirmou_em: null,
      prestador_confirmou_em: new Date(),
    },
    userId: 9,
  });

  const result = await state.confirm();
  const update = state.calls.find((call) => call.sql?.startsWith('UPDATE contratacoes'));
  assert.match(update.sql, /conclusao_confirmada_prestador_em/);
  assert.equal(result.prestador_confirmou, true);
  assert.equal(state.committed, true);
});

test('a user unrelated to the contract cannot confirm it', async (t) => {
  const state = setupConfirmation(t, {
    rows: [activeContract()],
    updatedRows: {},
    userId: 88,
  });

  await assert.rejects(
    state.confirm(),
    (error) => error instanceof AppError && error.status === 404,
  );
  assert.equal(state.calls.some((call) => call.sql?.startsWith('UPDATE contratacoes')), false);
  assert.equal(state.rolledBack, true);
  assert.equal(state.released, true);
});

test('a negative answer changes the contract to nao_atendido', async (t) => {
  const state = setupConfirmation(t, {
    rows: [activeContract()],
    updatedRows: {
      id: '71',
      status: 'nao_atendido',
      cliente_confirmou_em: null,
      prestador_confirmou_em: null,
    },
    userId: 3,
    wasAttended: false,
  });

  const result = await state.confirm();
  const update = state.calls.find((call) => call.sql?.startsWith('UPDATE contratacoes'));
  assert.match(update.sql, /SET status = 'nao_atendido'/);
  assert.equal(result.status, 'nao_atendido');
  assert.equal(state.committed, true);
});

test('a terminal nao_atendido contract cannot be changed back to attended', async (t) => {
  const state = setupConfirmation(t, {
    rows: [activeContract({ status: 'nao_atendido' })],
    updatedRows: {},
    userId: 3,
    wasAttended: true,
  });

  await assert.rejects(
    state.confirm(),
    (error) => error instanceof AppError && error.status === 409,
  );
  assert.equal(state.calls.some((call) => call.sql?.startsWith('UPDATE contratacoes')), false);
  assert.equal(state.rolledBack, true);
});

test('a completed attended contract cannot be changed to nao_atendido', async (t) => {
  const state = setupConfirmation(t, {
    rows: [activeContract({
      status: 'atendido',
      cliente_confirmou_em: new Date(),
      prestador_confirmou_em: new Date(),
    })],
    updatedRows: {},
    userId: 3,
    wasAttended: false,
  });

  await assert.rejects(
    state.confirm(),
    (error) => error instanceof AppError && error.status === 409,
  );
  assert.equal(state.calls.some((call) => call.sql?.startsWith('UPDATE contratacoes')), false);
  assert.equal(state.rolledBack, true);
});
