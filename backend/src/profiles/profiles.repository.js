const { pool } = require('../config/database');

function mapProfile(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    nome_perfil: row.nome_perfil,
    descricao: row.descricao,
    status: row.status,
  };
}

async function findByOwnerId(userId) {
  const [rows] = await pool.execute(
    `SELECT id, nome_perfil, descricao, status
     FROM perfis_profissionais
     WHERE usuario_id = ?
     LIMIT 1`,
    [userId],
  );
  return mapProfile(rows[0]);
}

async function createForOwner(userId, { nome_perfil, descricao }) {
  const [result] = await pool.execute(
    `INSERT INTO perfis_profissionais (usuario_id, nome_perfil, descricao)
     VALUES (?, ?, ?)`,
    [userId, nome_perfil, descricao ?? null],
  );
  return {
    id: Number(result.insertId),
    nome_perfil,
    descricao: descricao ?? null,
    status: 'ativo',
  };
}

async function updateForOwner(userId, fields) {
  const assignments = [];
  const values = [];
  if (fields.nome_perfil !== undefined) {
    assignments.push('nome_perfil = ?');
    values.push(fields.nome_perfil);
  }
  if (fields.descricao !== undefined) {
    assignments.push('descricao = ?');
    values.push(fields.descricao);
  }
  if (fields.status !== undefined) {
    assignments.push('status = ?');
    values.push(fields.status);
  }
  values.push(userId);
  await pool.execute(
    `UPDATE perfis_profissionais
     SET ${assignments.join(', ')}
     WHERE usuario_id = ?`,
    values,
  );
  return findByOwnerId(userId);
}

async function findPublicProfile(profileId) {
  const [profileRows] = await pool.execute(
    `SELECT p.id, p.nome_perfil, p.descricao, p.status
     FROM perfis_profissionais p
     INNER JOIN usuarios u ON u.id = p.usuario_id
     WHERE p.id = ? AND p.status = 'ativo' AND u.ativo = TRUE
     LIMIT 1`,
    [profileId],
  );
  const profile = mapProfile(profileRows[0]);
  if (!profile) return null;

  const [serviceRows] = await pool.execute(
    `SELECT
       s.id,
       s.nome,
       s.descricao,
       s.valor_min,
       s.bairro,
       s.cidade,
       s.criado_em,
       c.id AS categoria_id,
       c.nome AS categoria
     FROM servicos s
     INNER JOIN categorias c ON c.id = s.categoria_id
     INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
     WHERE p.id = ? AND s.status = 'ativo' AND c.ativa = TRUE
       AND (
         EXISTS (
           SELECT 1
           FROM telefones t_service
           WHERE t_service.id = s.telefone_id
             AND t_service.usuario_id = p.usuario_id
         )
         OR EXISTS (
           SELECT 1
           FROM telefones t_primary
           WHERE t_primary.usuario_id = p.usuario_id
             AND t_primary.principal = TRUE
         )
       )
     ORDER BY s.criado_em DESC, s.id DESC`,
    [profileId],
  );

  const [reputationRows] = await pool.execute(
    `SELECT COUNT(a.id) AS total_avaliacoes, AVG(a.nota) AS media
     FROM avaliacoes a
     INNER JOIN contratacoes ct ON ct.id = a.contratacao_id
     INNER JOIN servicos s ON s.id = ct.servico_id
     WHERE s.perfil_id = ?
       AND a.moderacao IN ('publicada', 'comentario_oculto')`,
    [profileId],
  );

  const [reviewRows] = await pool.execute(
    `SELECT
       a.id,
       a.nota,
       CASE
         WHEN a.moderacao = 'publicada' THEN a.comentario
         ELSE NULL
       END AS comentario,
       a.data
     FROM avaliacoes a
     INNER JOIN contratacoes ct ON ct.id = a.contratacao_id
     INNER JOIN servicos s ON s.id = ct.servico_id
     WHERE s.perfil_id = ?
       AND a.moderacao IN ('publicada', 'comentario_oculto')
     ORDER BY a.data DESC, a.id DESC
     LIMIT 10`,
    [profileId],
  );

  const reputation = reputationRows[0];
  return {
    profile,
    services: serviceRows.map((service) => ({
      id: Number(service.id),
      nome: service.nome,
      descricao: service.descricao,
      valor_min: service.valor_min === null ? null : Number(service.valor_min),
      bairro: service.bairro,
      cidade: service.cidade,
      criado_em: service.criado_em,
      categoria: { id: Number(service.categoria_id), nome: service.categoria },
    })),
    reputation: {
      media: reputation.media === null ? null : Math.round(Number(reputation.media) * 10) / 10,
      total_avaliacoes: Number(reputation.total_avaliacoes),
    },
    reviews: reviewRows.map((review) => ({
      id: Number(review.id),
      nota: Number(review.nota),
      comentario: review.comentario,
      data: review.data,
    })),
  };
}

module.exports = {
  createForOwner,
  findByOwnerId,
  findPublicProfile,
  updateForOwner,
};
