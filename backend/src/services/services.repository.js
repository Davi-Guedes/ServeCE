const { pool } = require('../config/database');

const serviceSelect = `SELECT
    s.id,
    s.perfil_id,
    s.categoria_id,
    s.nome,
    s.descricao,
    s.valor_min,
    s.bairro,
    s.cidade,
    s.status,
    s.criado_em,
    c.nome AS categoria_nome,
    p.nome_perfil`;

const serviceFrom = `FROM servicos s
  INNER JOIN categorias c ON c.id = s.categoria_id
  INNER JOIN perfis_profissionais p ON p.id = s.perfil_id`;

function mapService(row) {
  if (!row) return null;

  return {
    id: Number(row.id),
    nome: row.nome,
    descricao: row.descricao,
    valor_min: row.valor_min === null ? null : Number(row.valor_min),
    bairro: row.bairro,
    cidade: row.cidade,
    status: row.status,
    criado_em: row.criado_em,
    categoria: {
      id: Number(row.categoria_id),
      nome: row.categoria_nome,
    },
    perfil: {
      id: Number(row.perfil_id),
      nome_perfil: row.nome_perfil,
    },
  };
}

async function findProfileByOwnerId(userId) {
  const [rows] = await pool.execute(
    `SELECT p.id, p.status
     FROM perfis_profissionais p
     INNER JOIN usuarios u ON u.id = p.usuario_id
     WHERE p.usuario_id = ? AND u.ativo = TRUE
     LIMIT 1`,
    [userId],
  );

  if (!rows[0]) return null;
  return { id: Number(rows[0].id), status: rows[0].status };
}

async function isActiveCategory(categoryId) {
  const [rows] = await pool.execute(
    'SELECT id FROM categorias WHERE id = ? AND ativa = TRUE LIMIT 1',
    [categoryId],
  );
  return rows.length > 0;
}

async function phoneBelongsToOwner(phoneId, userId) {
  const [rows] = await pool.execute(
    'SELECT id FROM telefones WHERE id = ? AND usuario_id = ? LIMIT 1',
    [phoneId, userId],
  );
  return rows.length > 0;
}

async function hasPrimaryPhone(userId) {
  const [rows] = await pool.execute(
    `SELECT id
     FROM telefones
     WHERE usuario_id = ? AND principal = TRUE
     LIMIT 1`,
    [userId],
  );
  return rows.length > 0;
}

async function hasContactPhoneForService(userId, serviceId) {
  const [rows] = await pool.execute(
    `SELECT s.id
     FROM servicos s
     INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
     WHERE s.id = ? AND p.usuario_id = ?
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
     LIMIT 1`,
    [serviceId, userId],
  );
  return rows.length > 0;
}

async function listPublic(filters) {
  const conditions = [
    "s.status = 'ativo'",
    "p.status = 'ativo'",
    'u.ativo = TRUE',
    'c.ativa = TRUE',
    `(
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
    )`,
  ];
  const values = [];

  if (filters.categoria_id !== undefined) {
    conditions.push('s.categoria_id = ?');
    values.push(filters.categoria_id);
  }
  if (filters.cidade !== undefined) {
    conditions.push('s.cidade = ?');
    values.push(filters.cidade);
  }
  if (filters.bairro !== undefined) {
    conditions.push('s.bairro = ?');
    values.push(filters.bairro);
  }
  if (filters.preco_min !== undefined) {
    conditions.push('s.valor_min >= ?');
    values.push(filters.preco_min);
  }
  if (filters.preco_max !== undefined) {
    conditions.push('s.valor_min <= ?');
    values.push(filters.preco_max);
  }
  if (filters.q !== undefined) {
    const searchTerm = '%' + filters.q.replace(/[\\%_]/g, (character) => '\\' + character) + '%';
    conditions.push(
      '(s.nome LIKE ? OR s.descricao LIKE ? OR p.nome_perfil LIKE ? OR c.nome LIKE ?)',
    );
    values.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  const whereSql = conditions.join(' AND ');
  const orderBy = {
    'menor-preco': 's.valor_min IS NULL, s.valor_min ASC, ',
    'maior-preco': 's.valor_min IS NULL, s.valor_min DESC, ',
    avaliacao: 'media_avaliacao DESC, ',
  }[filters.ordem] || '';

  const requestedPage = filters.page || 1;
  const limit = filters.limit || 12;

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     ${serviceFrom}
     INNER JOIN usuarios u ON u.id = p.usuario_id
     WHERE ${whereSql}`,
    values,
  );
  const total = Number(countRows[0]?.total || 0);
  const totalPages = Math.ceil(total / limit);
  const page = totalPages === 0 ? 1 : Math.min(requestedPage, totalPages);
  const offset = (page - 1) * limit;

  const [rows] = await pool.execute(
    `${serviceSelect}, reputacao.media_avaliacao
     ${serviceFrom}
     INNER JOIN usuarios u ON u.id = p.usuario_id
     LEFT JOIN (
       SELECT sa.perfil_id, AVG(a.nota) AS media_avaliacao
       FROM avaliacoes a
       INNER JOIN contratacoes ct ON ct.id = a.contratacao_id
       INNER JOIN servicos sa ON sa.id = ct.servico_id
       WHERE a.moderacao IN ('publicada', 'comentario_oculto')
       GROUP BY sa.perfil_id
     ) reputacao ON reputacao.perfil_id = p.id
     WHERE ${whereSql}
     ORDER BY ${orderBy}s.criado_em DESC, s.id DESC
     LIMIT ? OFFSET ?`,
    [...values, limit, offset],
  );

  return {
    services: rows.map((row) => ({
      ...mapService(row),
      media_avaliacao: row.media_avaliacao == null
        ? null
        : Math.round(Number(row.media_avaliacao) * 10) / 10,
    })),
    pagination: { page, limit, total, total_pages: totalPages },
  };
}

async function listMine(userId) {
  const [rows] = await pool.execute(
    `${serviceSelect} ${serviceFrom}
     WHERE p.usuario_id = ? AND s.status <> 'removido'
     ORDER BY s.criado_em DESC, s.id DESC`,
    [userId],
  );
  return rows.map(mapService);
}

async function createForProfile(profileId, data) {
  const [result] = await pool.execute(
    `INSERT INTO servicos
       (perfil_id, categoria_id, telefone_id, nome, descricao, valor_min, bairro, cidade)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      profileId, data.categoria_id, data.telefone_id ?? null, data.nome,
      data.descricao ?? null, data.valor_min ?? null, data.bairro ?? null, data.cidade,
    ],
  );
  return findById(result.insertId);
}

async function findOwnedById(userId, serviceId) {
  const [rows] = await pool.execute(
    `${serviceSelect} ${serviceFrom}
     WHERE p.usuario_id = ? AND s.id = ? AND s.status <> 'removido'
     LIMIT 1`,
    [userId, serviceId],
  );
  return mapService(rows[0]);
}

async function updateOwned(userId, serviceId, fields) {
  const assignments = [];
  const values = [];
  const columnByField = {
    bairro: 'bairro',
    categoria_id: 'categoria_id',
    cidade: 'cidade',
    descricao: 'descricao',
    nome: 'nome',
    status: 'status',
    telefone_id: 'telefone_id',
    valor_min: 'valor_min',
  };

  for (const [field, column] of Object.entries(columnByField)) {
    if (fields[field] !== undefined) {
      assignments.push(`s.${column} = ?`);
      values.push(fields[field]);
    }
  }

  values.push(serviceId, userId);
  await pool.execute(
    `UPDATE servicos s
     INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
     SET ${assignments.join(', ')}
     WHERE s.id = ? AND p.usuario_id = ? AND s.status <> 'removido'`,
    values,
  );
  return findOwnedById(userId, serviceId);
}

async function removeOwned(userId, serviceId) {
  const [result] = await pool.execute(
    `UPDATE servicos s
     INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
     SET s.status = 'removido'
     WHERE s.id = ? AND p.usuario_id = ? AND s.status <> 'removido'`,
    [serviceId, userId],
  );
  return result.affectedRows > 0;
}

async function findById(serviceId) {
  const [rows] = await pool.execute(
    `${serviceSelect} ${serviceFrom}
     WHERE s.id = ?
     LIMIT 1`,
    [serviceId],
  );
  return mapService(rows[0]);
}

module.exports = {
  createForProfile,
  findById,
  findOwnedById,
  findProfileByOwnerId,
  hasContactPhoneForService,
  hasPrimaryPhone,
  isActiveCategory,
  listMine,
  listPublic,
  phoneBelongsToOwner,
  removeOwned,
  updateOwned,
};
