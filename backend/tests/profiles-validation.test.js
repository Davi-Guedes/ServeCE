const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createProfileSchema,
  profileIdSchema,
  updateProfileSchema,
} = require('../src/profiles/profiles.schemas');

test('profile creation trims values and rejects client-assigned ownership', () => {
  const valid = createProfileSchema.safeParse({
    nome_perfil: '  Eletricista do Centro ',
    descricao: '  Atendimento residencial  ',
  });

  assert.equal(valid.success, true);
  assert.deepEqual(valid.data, {
    nome_perfil: 'Eletricista do Centro',
    descricao: 'Atendimento residencial',
  });

  assert.equal(
    createProfileSchema.safeParse({
      nome_perfil: 'Perfil',
      usuario_id: 42,
    }).success,
    false,
  );
});

test('profile description can be explicitly cleared', () => {
  assert.deepEqual(
    updateProfileSchema.safeParse({ descricao: null }),
    {
      success: true,
      data: { descricao: null },
    },
  );
});

test('profile updates require editable fields and reject ownership changes', () => {
  assert.equal(updateProfileSchema.safeParse({}).success, false);
  assert.equal(updateProfileSchema.safeParse({ usuario_id: 42 }).success, false);
  assert.equal(updateProfileSchema.safeParse({ status: 'removido' }).success, false);
  assert.equal(
    updateProfileSchema.safeParse({ nome_perfil: 'Novo nome', status: 'inativo' }).success,
    true,
  );
});

test('public profile ids must be positive safe integers', () => {
  assert.equal(profileIdSchema.safeParse('15').data, 15);
  assert.equal(profileIdSchema.safeParse('0').success, false);
  assert.equal(profileIdSchema.safeParse('1.5').success, false);
  assert.equal(profileIdSchema.safeParse('9007199254740992').success, false);
});
