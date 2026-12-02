process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const profilesRepository = require('../src/profiles/profiles.repository');

test('public profile reputation and reviews use the same moderation policy', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql, values) => {
    calls.push({ sql, values });
    if (sql.includes('SELECT p.id, p.nome_perfil')) {
      return [[{ id: '7', nome_perfil: 'Eletricista', descricao: null, status: 'ativo' }]];
    }
    if (sql.includes('SELECT\n       s.id')) return [[]];
    if (sql.includes('COUNT(a.id) AS total_avaliacoes')) {
      return [[{ total_avaliacoes: '2', media: '4.5' }]];
    }
    if (sql.includes('CASE\n         WHEN a.moderacao')) {
      return [[
        { id: '10', nota: '5', comentario: 'Ótimo serviço', data: '2026-12-01' },
        { id: '11', nota: '4', comentario: null, data: '2026-11-30' },
      ]];
    }
    throw new Error('Unexpected SQL query');
  });

  const result = await profilesRepository.findPublicProfile(7);

  assert.deepEqual(result.reputation, { media: 4.5, total_avaliacoes: 2 });
  assert.equal(result.reviews.length, 2);
  assert.equal(result.reviews[1].comentario, null);
  const reputationQuery = calls.find(({ sql }) => sql.includes('COUNT(a.id) AS total_avaliacoes'));
  const reviewsQuery = calls.find(({ sql }) => sql.includes('CASE\n         WHEN a.moderacao'));
  assert.ok(reputationQuery.sql.includes("a.moderacao IN ('publicada', 'comentario_oculto')"));
  assert.ok(reviewsQuery.sql.includes("a.moderacao IN ('publicada', 'comentario_oculto')"));
  assert.deepEqual(reputationQuery.values, [7]);
  assert.deepEqual(reviewsQuery.values, [7]);
});

test('public profile returns null average when no public reviews exist', async (t) => {
  t.mock.method(pool, 'execute', async (sql) => {
    if (sql.includes('SELECT p.id, p.nome_perfil')) {
      return [[{ id: '7', nome_perfil: 'Eletricista', descricao: null, status: 'ativo' }]];
    }
    if (sql.includes('SELECT\n       s.id')) return [[]];
    if (sql.includes('COUNT(a.id) AS total_avaliacoes')) {
      return [[{ total_avaliacoes: '0', media: null }]];
    }
    if (sql.includes('CASE\n         WHEN a.moderacao')) return [[]];
    throw new Error('Unexpected SQL query');
  });

  const result = await profilesRepository.findPublicProfile(7);
  assert.deepEqual(result.reputation, { media: null, total_avaliacoes: 0 });
  assert.deepEqual(result.reviews, []);
});
