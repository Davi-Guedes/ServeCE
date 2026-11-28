const { pool } = require('../config/database');

function toPublicUser(row) {
  if (!row) {
    return null;
  }

  return {
    id: Number(row.id),
    nome: row.nome,
    email: row.email,
    telefone: row.telefone || null,
    role: Number(row.is_admin) === 1 ? 'admin' : 'user',
  };
}

async function findByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT id, nome, email, senha_hash, is_admin, ativo
     FROM usuarios
     WHERE email = ?
     LIMIT 1`,
    [email],
  );

  return rows[0] || null;
}

async function findActiveUserById(userId) {
  const [rows] = await pool.execute(
    `SELECT u.id, u.nome, u.email, u.is_admin, t.numero AS telefone
     FROM usuarios u
     LEFT JOIN telefones t
       ON t.id = (
         SELECT t2.id
         FROM telefones t2
         WHERE t2.usuario_id = u.id AND t2.principal = TRUE
         ORDER BY t2.id
         LIMIT 1
       )
     WHERE u.id = ? AND u.ativo = TRUE
     LIMIT 1`,
    [userId],
  );

  return toPublicUser(rows[0]);
}

async function createUser({ nome, email, passwordHash }) {
  const [result] = await pool.execute(
    `INSERT INTO usuarios (nome, email, senha_hash)
     VALUES (?, ?, ?)`,
    [nome, email, passwordHash],
  );

  return Number(result.insertId);
}

module.exports = { createUser, findActiveUserById, findByEmail };
