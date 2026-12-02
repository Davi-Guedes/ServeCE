process.env.DB_HOST ||= '127.0.0.1';
process.env.DB_PORT ||= '3306';
process.env.DB_NAME ||= 'servece_test';
process.env.DB_USER ||= 'servece_test';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../src/config/database');
const servicesRepository = require('../src/services/services.repository');
const profilesRepository = require('../src/profiles/profiles.repository');

test('public service search does not query or return provider phone numbers', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql) => {
    calls.push(sql);
    if (sql.includes('SELECT COUNT(*) AS total')) return [[{ total: 1 }]];
    return [[{
      id: '20',
      perfil_id: '9',
      categoria_id: '2',
      nome: 'Instalação elétrica',
      descricao: 'Serviço residencial',
      valor_min: '80.00',
      bairro: 'Centro',
      cidade: 'Sobral',
      status: 'ativo',
      criado_em: '2026-12-01T10:00:00.000Z',
      categoria_nome: 'Elétrica',
      nome_perfil: 'Eletricista do Centro',
      telefone: '88999990000',
      media_avaliacao: null,
    }]];
  });

  const result = await servicesRepository.listPublic({ page: 1, limit: 12 });

  assert.equal(calls.length, 2);
  assert.ok(calls[1].includes('t_primary.principal = TRUE'));
  assert.equal(/t_(?:service|primary)\.numero/.test(calls[1]), false);
  assert.equal(Object.hasOwn(result.services[0], 'telefone'), false);
});

test('public profile does not expose provider phone numbers in service details', async (t) => {
  const calls = [];
  t.mock.method(pool, 'execute', async (sql) => {
    calls.push(sql);
    if (sql.includes('FROM perfis_profissionais p')) {
      return [[{ id: '9', nome_perfil: 'Eletricista do Centro', descricao: null, status: 'ativo' }]];
    }
    if (sql.includes('FROM servicos s')) {
      return [[{
        id: '20',
        nome: 'Instalação elétrica',
        descricao: 'Serviço residencial',
        valor_min: '80.00',
        bairro: 'Centro',
        cidade: 'Sobral',
        criado_em: '2026-12-01T10:00:00.000Z',
        categoria_id: '2',
        categoria: 'Elétrica',
        telefone: '88999990000',
      }]];
    }
    if (sql.includes('COUNT(a.id)')) return [[{ total_avaliacoes: '0', media: null }]];
    return [[]];
  });

  const result = await profilesRepository.findPublicProfile(9);

  assert.equal(calls.length, 4);
  assert.ok(calls[1].includes('t_primary.principal = TRUE'));
  assert.equal(/t_(?:service|primary)\.numero/.test(calls[1]), false);
  assert.equal(Object.hasOwn(result.services[0], 'telefone'), false);
});
