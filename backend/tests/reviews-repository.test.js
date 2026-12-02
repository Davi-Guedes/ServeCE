process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const AppError = require('../src/common/errors/app-error');
const reviewsRepository = require('../src/reviews/reviews.repository');

function setupConnection(t, { contractRows, existingRows = [], reviewRows = [], insertId = 91 }) {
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
      if (sql.includes('FROM contratacoes')) return [contractRows];
      if (sql.includes('FROM avaliacoes') && sql.includes('LIMIT 1') && !sql.includes('WHERE id = ?')) {
        return [existingRows];
      }
      if (sql.includes('INSERT INTO avaliacoes')) return [{ insertId }];
      if (sql.includes('FROM avaliacoes') && sql.includes('WHERE id = ?')) return [reviewRows];
      throw new Error('Consulta inesperada: ' + sql);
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

function attendedContract(overrides = {}) {
  return {
    id: '12',
    cliente_id: '7',
    status: 'atendido',
    cliente_confirmou_em: new Date('2026-11-30T12:00:00.000Z'),
    prestador_confirmou_em: new Date('2026-11-30T12:05:00.000Z'),
    ...overrides,
  };
}

test('client can evaluate their attended contract and the review is committed', async (t) => {
  const state = setupConnection(t, {
    contractRows: [attendedContract()],
    reviewRows: [{
      id: '91',
      contract_id: '12',
      nota: 5,
      comentario: 'Excelente atendimento.',
      data: new Date('2026-12-01T10:00:00.000Z'),
    }],
  });

  const result = await reviewsRepository.createForClient(7, {
    contract_id: 12,
    nota: 5,
    comentario: 'Excelente atendimento.',
  });

  const insert = state.calls.find((call) => call.sql?.includes('INSERT INTO avaliacoes'));
  assert.deepEqual(insert.values, [12, 5, 'Excelente atendimento.']);
  assert.deepEqual(result, {
    id: 91,
    contract_id: 12,
    nota: 5,
    comentario: 'Excelente atendimento.',
    data: new Date('2026-12-01T10:00:00.000Z'),
  });
  assert.equal(state.committed, true);
  assert.equal(state.rolledBack, false);
  assert.equal(state.released, true);
});

test('review rejects a contract that does not belong to the authenticated client', async (t) => {
  const state = setupConnection(t, { contractRows: [attendedContract({ cliente_id: '8' })] });

  await assert.rejects(
    reviewsRepository.createForClient(7, { contract_id: 12, nota: 5, comentario: null }),
    (error) => error instanceof AppError && error.status === 404,
  );

  assert.equal(state.calls.some((call) => call.sql?.includes('INSERT INTO avaliacoes')), false);
  assert.equal(state.rolledBack, true);
  assert.equal(state.released, true);
});

test('review rejects a contract that is not attended and confirmed by both parties', async (t) => {
  const cases = [
    attendedContract({ status: 'contatado' }),
    attendedContract({ cliente_confirmou_em: null }),
    attendedContract({ prestador_confirmou_em: null }),
  ];

  for (const contract of cases) {
    const state = setupConnection(t, { contractRows: [contract] });
    await assert.rejects(
      reviewsRepository.createForClient(7, { contract_id: 12, nota: 4, comentario: null }),
      (error) => error instanceof AppError && error.status === 409,
    );
    assert.equal(state.calls.some((call) => call.sql?.includes('INSERT INTO avaliacoes')), false);
    assert.equal(state.rolledBack, true);
  }
});

test('review rejects a second evaluation for the same contract', async (t) => {
  const state = setupConnection(t, {
    contractRows: [attendedContract()],
    existingRows: [{ id: '88' }],
  });

  await assert.rejects(
    reviewsRepository.createForClient(7, { contract_id: 12, nota: 4, comentario: null }),
    (error) => error instanceof AppError && error.status === 409,
  );

  assert.equal(state.calls.some((call) => call.sql?.includes('INSERT INTO avaliacoes')), false);
  assert.equal(state.rolledBack, true);
});
