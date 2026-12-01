process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const AppError = require('../src/common/errors/app-error');
const contractsRepository = require('../src/contracts/contracts.repository');

function setupConnection(t, { serviceRows, pendingRows = [], insertId = 51 }) {
  const calls = [];
  let committed = false;
  let rolledBack = false;
  let released = false;

  const connection = {
    async beginTransaction() {
      calls.push({ action: 'begin' });
    },
    async execute(sql, values) {
      calls.push({ action: 'execute', sql, values });
      if (sql.includes('FROM servicos s')) return [serviceRows];
      if (sql.includes('FROM contratacoes')) return [pendingRows];
      if (sql.includes('INSERT INTO contratacoes')) return [{ insertId }];
      throw new Error('Consulta inesperada no teste: ' + sql);
    },
    async commit() {
      committed = true;
      calls.push({ action: 'commit' });
    },
    async rollback() {
      rolledBack = true;
      calls.push({ action: 'rollback' });
    },
    release() {
      released = true;
    },
  };

  t.mock.method(pool, 'getConnection', async () => connection);

  return {
    calls,
    get committed() { return committed; },
    get rolledBack() { return rolledBack; },
    get released() { return released; },
  };
}

function activeService(overrides = {}) {
  return {
    id: '20',
    servico_status: 'ativo',
    prestador_id: '9',
    perfil_status: 'ativo',
    prestador_ativo: 1,
    categoria_ativa: 1,
    telefone: '88999990000',
    ...overrides,
  };
}

test('contract creation records the request and returns the provider phone after commit', async (t) => {
  const state = setupConnection(t, { serviceRows: [activeService()] });

  const contract = await contractsRepository.createForClient(3, 20);

  assert.deepEqual(contract, {
    id: 51,
    service_id: 20,
    status: 'contatado',
    telefone: '88999990000',
    ja_existente: false,
  });
  assert.equal(state.calls.filter((call) => call.action === 'execute').length, 3);
  assert.deepEqual(state.calls[2].values, [3, 20]);
  assert.equal(state.committed, true);
  assert.equal(state.rolledBack, false);
  assert.equal(state.released, true);
});

test('contract creation reuses an existing pending request instead of inserting a duplicate', async (t) => {
  const state = setupConnection(t, {
    serviceRows: [activeService()],
    pendingRows: [{ id: '44' }],
  });

  const contract = await contractsRepository.createForClient(3, 20);

  assert.equal(contract.id, 44);
  assert.equal(contract.ja_existente, true);
  assert.equal(contract.telefone, '88999990000');
  assert.equal(state.calls.some((call) => call.sql?.includes('INSERT INTO contratacoes')), false);
  assert.equal(state.committed, true);
  assert.equal(state.rolledBack, false);
});

test('contract creation rejects an unknown service and rolls back', async (t) => {
  const state = setupConnection(t, { serviceRows: [] });

  await assert.rejects(
    contractsRepository.createForClient(3, 20),
    (error) => error instanceof AppError && error.status === 404,
  );

  assert.equal(state.rolledBack, true);
  assert.equal(state.committed, false);
});

test('contract creation rejects the provider hiring their own service', async (t) => {
  const state = setupConnection(t, {
    serviceRows: [activeService({ prestador_id: '3' })],
  });

  await assert.rejects(
    contractsRepository.createForClient(3, 20),
    (error) => error instanceof AppError && error.status === 409,
  );

  assert.equal(state.calls.some((call) => call.sql?.includes('INSERT INTO contratacoes')), false);
  assert.equal(state.rolledBack, true);
});

test('contract creation rejects inactive services and services without a provider phone', async (t) => {
  const inactive = setupConnection(t, {
    serviceRows: [activeService({ servico_status: 'pausado' })],
  });

  await assert.rejects(
    contractsRepository.createForClient(3, 20),
    (error) => error instanceof AppError && error.status === 409,
  );
  assert.equal(inactive.rolledBack, true);

  const withoutPhone = setupConnection(t, {
    serviceRows: [activeService({ telefone: null })],
  });

  await assert.rejects(
    contractsRepository.createForClient(3, 20),
    (error) => error instanceof AppError && error.status === 409,
  );
  assert.equal(withoutPhone.rolledBack, true);
});
