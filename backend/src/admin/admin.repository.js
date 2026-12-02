const { pool } = require('../config/database');

function pageResult(rows, total, requestedPage, limit) {
  const totalPages = Math.ceil(total / limit);
  const page = totalPages === 0 ? 1 : Math.min(requestedPage, totalPages);

  return {
    rows,
    pagination: {
      page,
      limit,
      total,
      total_pages: totalPages,
    },
  };
}

function escapeLike(value) {
  return `%${value.replace(/[\\%_]/g, (character) => `\\${character}`)}%`;
}

async function findCategoryById(categoryId) {
  const [rows] = await pool.execute(
    'SELECT id, nome, ativa FROM categorias WHERE id = ? LIMIT 1',
    [categoryId],
  );

  if (!rows[0]) {
    return null;
  }

  return {
    id: Number(rows[0].id),
    nome: rows[0].nome,
    ativa: Boolean(rows[0].ativa),
  };
}

async function listCategories() {
  const [rows] = await pool.execute(
    `SELECT id, nome, ativa
     FROM categorias
     ORDER BY ativa DESC, nome, id`,
  );

  return rows.map((row) => ({
    id: Number(row.id),
    nome: row.nome,
    ativa: Boolean(row.ativa),
  }));
}

async function createCategory(nome) {
  const [result] = await pool.execute('INSERT INTO categorias (nome) VALUES (?)', [nome]);
  return findCategoryById(result.insertId);
}

async function updateCategory(categoryId, fields) {
  const assignments = [];
  const values = [];

  if (fields.nome !== undefined) {
    assignments.push('nome = ?');
    values.push(fields.nome);
  }

  if (fields.ativa !== undefined) {
    assignments.push('ativa = ?');
    values.push(fields.ativa);
  }

  values.push(categoryId);
  await pool.execute(
    `UPDATE categorias SET ${assignments.join(', ')} WHERE id = ?`,
    values,
  );

  return findCategoryById(categoryId);
}

async function deactivateCategory(categoryId) {
  await pool.execute('UPDATE categorias SET ativa = FALSE WHERE id = ?', [categoryId]);
  return findCategoryById(categoryId);
}

async function findUserById(userId) {
  const [rows] = await pool.execute(
    `SELECT id, nome, email, is_admin, ativo
     FROM usuarios
     WHERE id = ?
     LIMIT 1`,
    [userId],
  );

  if (!rows[0]) {
    return null;
  }

  return {
    id: Number(rows[0].id),
    nome: rows[0].nome,
    email: rows[0].email,
    is_admin: Boolean(rows[0].is_admin),
    ativo: Boolean(rows[0].ativo),
  };
}

async function listUsers(filters) {
  const conditions = [];
  const values = [];

  if (filters.status === 'ativo') {
    conditions.push('u.ativo = TRUE');
  } else if (filters.status === 'bloqueado') {
    conditions.push('u.ativo = FALSE');
  }

  if (filters.q !== undefined) {
    conditions.push('(u.nome LIKE ? OR u.email LIKE ?)');
    const searchTerm = escapeLike(filters.q);
    values.push(searchTerm, searchTerm);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total FROM usuarios u ${whereSql}`,
    values,
  );
  const total = Number(countRows[0]?.total || 0);
  const totalPages = Math.ceil(total / filters.limit);
  const page = totalPages === 0 ? 1 : Math.min(filters.page, totalPages);
  const offset = (page - 1) * filters.limit;
  const [rows] = await pool.execute(
    `SELECT
       u.id,
       u.nome,
       u.email,
       u.is_admin,
       u.ativo,
       u.criado_em,
       EXISTS (
         SELECT 1 FROM perfis_profissionais p WHERE p.usuario_id = u.id
       ) AS possui_perfil_profissional
     FROM usuarios u
     ${whereSql}
     ORDER BY u.criado_em DESC, u.id DESC
     LIMIT ? OFFSET ?`,
    [...values, filters.limit, offset],
  );

  return pageResult(
    rows.map((row) => ({
      id: Number(row.id),
      nome: row.nome,
      email: row.email,
      is_admin: Boolean(row.is_admin),
      ativo: Boolean(row.ativo),
      criado_em: row.criado_em,
      possui_perfil_profissional: Boolean(row.possui_perfil_profissional),
    })),
    total,
    page,
    filters.limit,
  );
}

async function updateUserStatus(userId, ativo) {
  await pool.execute(
    'UPDATE usuarios SET ativo = ? WHERE id = ? AND is_admin = FALSE',
    [ativo, userId],
  );
  return findUserById(userId);
}

async function listServices(filters) {
  const conditions = [];
  const values = [];

  if (filters.status !== 'todos') {
    conditions.push('s.status = ?');
    values.push(filters.status);
  }

  if (filters.q !== undefined) {
    conditions.push('(s.nome LIKE ? OR p.nome_perfil LIKE ? OR c.nome LIKE ?)');
    const searchTerm = escapeLike(filters.q);
    values.push(searchTerm, searchTerm, searchTerm);
  }

  const whereSql = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
     FROM servicos s
     INNER JOIN categorias c ON c.id = s.categoria_id
     INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
     ${whereSql}`,
    values,
  );
  const total = Number(countRows[0]?.total || 0);
  const totalPages = Math.ceil(total / filters.limit);
  const page = totalPages === 0 ? 1 : Math.min(filters.page, totalPages);
  const offset = (page - 1) * filters.limit;
  const [rows] = await pool.execute(
    `SELECT
       s.id,
       s.nome,
       s.status,
       s.cidade,
       s.bairro,
       s.criado_em,
       c.id AS categoria_id,
       c.nome AS categoria_nome,
       p.id AS perfil_id,
       p.nome_perfil,
       u.id AS prestador_id,
       u.nome AS prestador_nome
     FROM servicos s
     INNER JOIN categorias c ON c.id = s.categoria_id
     INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
     INNER JOIN usuarios u ON u.id = p.usuario_id
     ${whereSql}
     ORDER BY s.criado_em DESC, s.id DESC
     LIMIT ? OFFSET ?`,
    [...values, filters.limit, offset],
  );

  return pageResult(
    rows.map((row) => ({
      id: Number(row.id),
      nome: row.nome,
      status: row.status,
      cidade: row.cidade,
      bairro: row.bairro,
      criado_em: row.criado_em,
      categoria: { id: Number(row.categoria_id), nome: row.categoria_nome },
      perfil: { id: Number(row.perfil_id), nome_perfil: row.nome_perfil },
      prestador: { id: Number(row.prestador_id), nome: row.prestador_nome },
    })),
    total,
    page,
    filters.limit,
  );
}

async function updateServiceStatus(serviceId, status) {
  await pool.execute('UPDATE servicos SET status = ? WHERE id = ?', [status, serviceId]);
  const [rows] = await pool.execute(
    `SELECT s.id, s.nome, s.status
     FROM servicos s
     WHERE s.id = ?
     LIMIT 1`,
    [serviceId],
  );

  return rows[0]
    ? { id: Number(rows[0].id), nome: rows[0].nome, status: rows[0].status }
    : null;
}

async function getMetrics() {
  const [userRows] = await pool.execute(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(ativo = TRUE), 0) AS ativos,
       COALESCE(SUM(ativo = FALSE), 0) AS bloqueados
     FROM usuarios`,
  );
  const [categoryRows] = await pool.execute(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(ativa = TRUE), 0) AS ativas
     FROM categorias`,
  );
  const [serviceRows] = await pool.execute(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(status = 'ativo'), 0) AS ativos,
       COALESCE(SUM(status = 'pausado'), 0) AS pausados,
       COALESCE(SUM(status = 'removido'), 0) AS removidos
     FROM servicos`,
  );
  const [reviewRows] = await pool.execute(
    `SELECT
       COUNT(*) AS total_publicadas,
       AVG(nota) AS media
     FROM avaliacoes
     WHERE moderacao = 'publicada'`,
  );

  return {
    usuarios: {
      total: Number(userRows[0].total),
      ativos: Number(userRows[0].ativos),
      bloqueados: Number(userRows[0].bloqueados),
    },
    categorias: {
      total: Number(categoryRows[0].total),
      ativas: Number(categoryRows[0].ativas),
    },
    servicos: {
      total: Number(serviceRows[0].total),
      ativos: Number(serviceRows[0].ativos),
      pausados: Number(serviceRows[0].pausados),
      removidos: Number(serviceRows[0].removidos),
    },
    avaliacoes: {
      total_publicadas: Number(reviewRows[0].total_publicadas),
      media: reviewRows[0].media === null ? null : Number(reviewRows[0].media),
    },
  };
}

module.exports = {
  createCategory,
  deactivateCategory,
  findCategoryById,
  findUserById,
  getMetrics,
  listCategories,
  listServices,
  listUsers,
  updateCategory,
  updateServiceStatus,
  updateUserStatus,
};
