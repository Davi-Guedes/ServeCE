process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const AppError = require('../src/common/errors/app-error');
const contractsRepository = require('../src/contracts/contracts.repository');

function setupConnection(t, { prestadorId, insertError = null }) {
  const calls = [];
  let rolledBack = false;
  let released = false;

  const connection = {
    async beginTransaction() {
      calls.push({ action: 'begin' });
    },
    async execute(sql, values) {
      calls.push({ action: 'execute', sql, values });

      if (sql.includes('FROM servicos s')) {
        return [[{
          id: '41',
          servico_status: 'ativo',
          prestador_id: String(prestadorId),
          perfil_status: 'ativo',
          prestador_ativo: 1,
          categoria_ativa: 1,
          telefone: '88999990000',
        }]];
      }

      if (sql.includes('FROM contratacoes')) return [[]];

      if (sql.includes('INSERT INTO contratacoes')) {
        if (insertError) throw insertError;
        return [{ insertId: 72 }];
      }

      throw new Error('Consulta inesperada no teste: ' + sql);
    },
    async commit() {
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
    get rolledBack() { return rolledBack; },
    get released() { return released; },
  };
}

test('Issue #27: backend rejects hiring a service owned by the authenticated client before INSERT', async (t) => {
  const state = setupConnection(t, { prestadorId: 7 });

  await assert.rejects(
    contractsRepository.createForClient(7, 41),
    (error) =>
      error instanceof AppError &&
      error.status === 409 &&
      error.message === 'Você não pode contratar o próprio anúncio.',
  );

  assert.equal(state.calls.some((call) => call.sql?.includes('INSERT INTO contratacoes')), false);
  assert.equal(state.rolledBack, true);
  assert.equal(state.released, true);
});

test('Issue #27: maps the database trigger protection to HTTP 409 and rolls back', async (t) => {
  const triggerError = new Error('Trigger rejected the contract.');
  triggerError.code = 'ER_SIGNAL_EXCEPTION';
  triggerError.sqlMessage = 'Você não pode contratar o próprio anúncio.';
  const state = setupConnection(t, { prestadorId: 8, insertError: triggerError });

  await assert.rejects(
    contractsRepository.createForClient(7, 41),
    (error) =>
      error instanceof AppError &&
      error.status === 409 &&
      error.message === 'Você não pode contratar o próprio anúncio.',
  );

  assert.equal(state.calls.some((call) => call.sql?.includes('INSERT INTO contratacoes')), true);
  assert.equal(state.rolledBack, true);
  assert.equal(state.released, true);
});
