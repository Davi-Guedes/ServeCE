const { pool } = require('../config/database');
const authRepository = require('../auth/auth.repository');

async function updatePersonalData(userId, data) {
  const connection = await pool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const fields = [];
    const values = [];

    if (data.nome !== undefined) {
      fields.push('nome = ?');
      values.push(data.nome);
    }

    if (data.email !== undefined) {
      fields.push('email = ?');
      values.push(data.email);
    }

    if (fields.length > 0) {
      values.push(userId);
      await connection.execute(
        `UPDATE usuarios SET ${fields.join(', ')} WHERE id = ?`,
        values,
      );
    }

    if (data.telefone !== undefined) {
      const [phones] = await connection.execute(
        `SELECT id
         FROM telefones
         WHERE usuario_id = ? AND principal = TRUE
         ORDER BY id
         LIMIT 1
         FOR UPDATE`,
        [userId],
      );

      if (phones.length > 0) {
        await connection.execute(
          'UPDATE telefones SET numero = ? WHERE id = ?',
          [data.telefone, phones[0].id],
        );
      } else {
        await connection.execute(
          `INSERT INTO telefones (usuario_id, numero, principal)
           VALUES (?, ?, TRUE)`,
          [userId, data.telefone],
        );
      }
    }

    await connection.commit();
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }
    throw error;
  } finally {
    connection.release();
  }

  return authRepository.findActiveUserById(userId);
}

module.exports = { updatePersonalData };
