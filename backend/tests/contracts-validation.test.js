const test = require('node:test');
const assert = require('node:assert/strict');
const { createContractSchema } = require('../src/contracts/contracts.schemas');

test('contract creation accepts a positive safe service id', () => {
  const result = createContractSchema.safeParse({ service_id: 12 });

  assert.equal(result.success, true);
  assert.deepEqual(result.data, { service_id: 12 });
});

test('contract creation rejects missing, non-integer, non-positive and unsafe ids', () => {
  for (const service_id of [undefined, null, 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, '12']) {
    assert.equal(createContractSchema.safeParse({ service_id }).success, false);
  }
});

test('contract creation rejects client-supplied ownership and extra fields', () => {
  assert.equal(
    createContractSchema.safeParse({ service_id: 12, usuario_id: 99 }).success,
    false,
  );
  assert.equal(
    createContractSchema.safeParse({ service_id: 12, telefone: '88999990000' }).success,
    false,
  );
});
