const test = require('node:test');
const assert = require('node:assert/strict');
const { createReviewSchema } = require('../src/reviews/reviews.schemas');

test('review accepts a contract id and integer score from one to five', () => {
  const result = createReviewSchema.safeParse({
    contract_id: 12,
    nota: 5,
    comentario: 'Excelente atendimento.',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.contract_id, 12);
  assert.equal(result.data.nota, 5);
  assert.equal(result.data.comentario, 'Excelente atendimento.');
});

test('review accepts an omitted, null or blank optional comment', () => {
  const omitted = createReviewSchema.safeParse({ contract_id: 12, nota: 4 });
  const nullComment = createReviewSchema.safeParse({ contract_id: 12, nota: 4, comentario: null });
  const blank = createReviewSchema.safeParse({ contract_id: 12, nota: 4, comentario: '   ' });

  assert.equal(omitted.success, true);
  assert.equal(omitted.data.comentario, null);
  assert.equal(nullComment.success, true);
  assert.equal(nullComment.data.comentario, null);
  assert.equal(blank.success, true);
  assert.equal(blank.data.comentario, null);
});

test('review rejects invalid score, id and oversized comment', () => {
  for (const nota of [0, 6, 1.5, '5', null]) {
    assert.equal(createReviewSchema.safeParse({ contract_id: 12, nota }).success, false);
  }
  for (const contract_id of [0, -1, 1.5, '12', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(createReviewSchema.safeParse({ contract_id, nota: 5 }).success, false);
  }
  assert.equal(
    createReviewSchema.safeParse({ contract_id: 12, nota: 5, comentario: 'x'.repeat(2001) }).success,
    false,
  );
});

test('review rejects client-supplied ownership and unexpected fields', () => {
  assert.equal(
    createReviewSchema.safeParse({ contract_id: 12, nota: 5, usuario_id: 99 }).success,
    false,
  );
  assert.equal(
    createReviewSchema.safeParse({ contract_id: 12, nota: 5, moderacao: 'publicada' }).success,
    false,
  );
});
