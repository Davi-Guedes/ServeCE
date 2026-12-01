const { pool } = require('../config/database');

async function listActive() {
  const [rows] = await pool.execute(
    `SELECT id, nome
     FROM categorias
     WHERE ativa = TRUE
     ORDER BY nome, id`,
  );

  return rows.map((row) => ({
    id: Number(row.id),
    nome: row.nome,
  }));
}

module.exports = { listActive };
