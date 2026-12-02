const { pool } = require('../config/database');
const AppError = require('../common/errors/app-error');

function mapReview(row) {
  return {
    id: Number(row.id),
    contract_id: Number(row.contract_id),
    nota: Number(row.nota),
    comentario: row.comentario,
    data: row.data,
  };
}

function translateDatabaseError(error) {
  const message = error.sqlMessage || error.message || '';

  if (
    error.code === 'ER_DUP_ENTRY' ||
    message.includes('A contratação já possui uma avaliação.')
  ) {
    return new AppError(409, 'Esta contratação já possui uma avaliação.');
  }

  if (message.includes('A avaliação exige uma contratação atendida e confirmada pelas duas partes.')) {
    return new AppError(409, 'Só é possível avaliar uma contratação atendida e confirmada pelas duas partes.');
  }

  return error;
}

async function createForClient(userId, data) {
  const connection = await pool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [contractRows] = await connection.execute(
      `SELECT
         id,
         usuario_id AS cliente_id,
         status,
         conclusao_confirmada_cliente_em AS cliente_confirmou_em,
         conclusao_confirmada_prestador_em AS prestador_confirmou_em
       FROM contratacoes
       WHERE id = ?
       LIMIT 1
       FOR UPDATE`,
      [data.contract_id],
    );

    const contract = contractRows[0];
    if (!contract || Number(contract.cliente_id) !== Number(userId)) {
      throw new AppError(404, 'Contratação não encontrada.');
    }

    if (
      contract.status !== 'atendido' ||
      !contract.cliente_confirmou_em ||
      !contract.prestador_confirmou_em
    ) {
      throw new AppError(409, 'Só é possível avaliar uma contratação atendida e confirmada pelas duas partes.');
    }

    const [existingRows] = await connection.execute(
      `SELECT id
       FROM avaliacoes
       WHERE contratacao_id = ?
       LIMIT 1
       FOR UPDATE`,
      [data.contract_id],
    );

    if (existingRows[0]) {
      throw new AppError(409, 'Esta contratação já possui uma avaliação.');
    }

    const [insertResult] = await connection.execute(
      `INSERT INTO avaliacoes (contratacao_id, nota, comentario)
       VALUES (?, ?, ?)`,
      [data.contract_id, data.nota, data.comentario ?? null],
    );

    const [reviewRows] = await connection.execute(
      `SELECT
         id,
         contratacao_id AS contract_id,
         nota,
         comentario,
         data
       FROM avaliacoes
       WHERE id = ?
       LIMIT 1`,
      [insertResult.insertId],
    );

    await connection.commit();
    transactionStarted = false;

    return mapReview(reviewRows[0]);
  } catch (error) {
    if (transactionStarted) {
      try { await connection.rollback(); } catch { /* Preserva o erro original. */ }
    }
    throw translateDatabaseError(error);
  } finally {
    connection.release();
  }
}

module.exports = { createForClient };
