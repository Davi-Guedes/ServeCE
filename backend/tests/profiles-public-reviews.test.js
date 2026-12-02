process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const profilesRepository = require('../src/profiles/profiles.repository');

test('public profile includes comment-hidden ratings while hiding their comments', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql) => {
    calls.push(sql);

    if (sql.includes('SELECT p.id, p.nome_perfil')) {
      return [[{ id: 3, nome_perfil: 'Eletricista', descricao: null, status: 'ativo' }]];
    }

    if (sql.includes('SELECT COUNT(a.id)')) {
      return [[{ total_avaliacoes: 1, media: '5.0000' }]];
    }

    return [[]];
  });

  const result = await profilesRepository.findPublicProfile(3);

  assert.equal(result.reputation.media, 5);
  assert.equal(result.reputation.total_avaliacoes, 1);
  assert.ok(calls[1].includes('t_service.id = s.telefone_id'));
  assert.ok(calls[1].includes('t_primary.principal = TRUE'));
  assert.match(calls[2], /a\.moderacao IN \('publicada', 'comentario_oculto'\)/);
  assert.match(calls[3], /a\.moderacao IN \('publicada', 'comentario_oculto'\)/);
});
