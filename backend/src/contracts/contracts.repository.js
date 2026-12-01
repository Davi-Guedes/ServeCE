const { pool } = require('../config/database');
const AppError = require('../common/errors/app-error');

function isActive(value) {
  return value === true || Number(value) === 1;
}

function translateDatabaseError(error) {
  const message = error.sqlMessage || error.message || '';
  if (message.includes('Você não pode contratar o próprio anúncio.')) {
    return new AppError(409, 'Você não pode contratar o próprio anúncio.');
  }
  if (message.includes('Só é possível contratar um serviço ativo.')) {
    return new AppError(409, 'Este serviço não está mais disponível.');
  }
  if (message.includes('A contratação exige perfil, categoria e contas de cliente e prestador ativos.')) {
    return new AppError(409, 'O serviço ou uma das contas vinculadas não está mais ativo.');
  }
  return error;
}

async function createForClient(userId, serviceId) {
  const connection = await pool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [serviceRows] = await connection.execute(
      `SELECT
         s.id,
         s.status AS servico_status,
         p.usuario_id AS prestador_id,
         p.status AS perfil_status,
         prestador.ativo AS prestador_ativo,
         c.ativa AS categoria_ativa,
         COALESCE(
           (SELECT t_service.numero
            FROM telefones t_service
            WHERE t_service.id = s.telefone_id
              AND t_service.usuario_id = p.usuario_id),
           (SELECT t_primary.numero
            FROM telefones t_primary
            WHERE t_primary.usuario_id = p.usuario_id
              AND t_primary.principal = TRUE
            ORDER BY t_primary.id
            LIMIT 1)
         ) AS telefone
       FROM servicos s
       INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
       INNER JOIN usuarios prestador ON prestador.id = p.usuario_id
       INNER JOIN categorias c ON c.id = s.categoria_id
       WHERE s.id = ?
       LIMIT 1
       FOR UPDATE`,
      [serviceId],
    );

    const service = serviceRows[0];
    if (!service) throw new AppError(404, 'Serviço não encontrado.');

    if (
      service.servico_status !== 'ativo' ||
      service.perfil_status !== 'ativo' ||
      !isActive(service.prestador_ativo) ||
      !isActive(service.categoria_ativa)
    ) {
      throw new AppError(409, 'Este serviço não está mais disponível para contratação.');
    }

    if (Number(service.prestador_id) === Number(userId)) {
      throw new AppError(409, 'Você não pode contratar o próprio anúncio.');
    }
    if (!service.telefone) {
      throw new AppError(409, 'O prestador não possui telefone cadastrado para contato.');
    }

    const [pendingRows] = await connection.execute(
      `SELECT id
       FROM contratacoes
       WHERE usuario_id = ? AND servico_id = ? AND status = 'contatado'
       ORDER BY id DESC
       LIMIT 1
       FOR UPDATE`,
      [userId, serviceId],
    );

    const existingContract = pendingRows[0];
    let contractId;
    if (existingContract) {
      contractId = Number(existingContract.id);
    } else {
      const [insertResult] = await connection.execute(
        `INSERT INTO contratacoes (usuario_id, servico_id)
         VALUES (?, ?)`,
        [userId, serviceId],
      );
      contractId = Number(insertResult.insertId);
    }

    await connection.commit();
    transactionStarted = false;

    return {
      id: contractId,
      service_id: Number(serviceId),
      status: 'contatado',
      telefone: service.telefone,
      ja_existente: Boolean(existingContract),
    };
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
