const { pool } = require('../config/database');
const AppError = require('../common/errors/app-error');

function isActive(value) {
  return value === true || Number(value) === 1;
}

function mapContract(row) {
  return {
    id: Number(row.id),
    service_id: Number(row.service_id),
    service_nome: row.service_nome,
    categoria_nome: row.categoria_nome,
    perfil_nome: row.perfil_nome,
    cidade: row.cidade,
    bairro: row.bairro,
    cliente_nome: row.cliente_nome,
    prestador_nome: row.prestador_nome,
    data: row.data,
    status: row.status,
    cliente_confirmou: row.cliente_confirmou_em !== null,
    prestador_confirmou: row.prestador_confirmou_em !== null,
    avaliada: row.review_id !== null && row.review_id !== undefined,
  };
}

function mapConfirmation(row) {
  return {
    id: Number(row.id),
    status: row.status,
    cliente_confirmou: row.cliente_confirmou_em !== null,
    prestador_confirmou: row.prestador_confirmou_em !== null,
  };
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

const contractListSelect = `SELECT
    ct.id,
    ct.servico_id AS service_id,
    ct.data,
    ct.status,
    ct.conclusao_confirmada_cliente_em AS cliente_confirmou_em,
    ct.conclusao_confirmada_prestador_em AS prestador_confirmou_em,
    s.nome AS service_nome,
    s.cidade,
    s.bairro,
    cat.nome AS categoria_nome,
    p.nome_perfil AS perfil_nome,
    cliente.nome AS cliente_nome,
    prestador.nome AS prestador_nome,
    av.id AS review_id
  FROM contratacoes ct
  INNER JOIN servicos s ON s.id = ct.servico_id
  INNER JOIN categorias cat ON cat.id = s.categoria_id
  INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
  INNER JOIN usuarios cliente ON cliente.id = ct.usuario_id
  INNER JOIN usuarios prestador ON prestador.id = p.usuario_id
  LEFT JOIN avaliacoes av ON av.contratacao_id = ct.id`;

async function listForClient(userId) {
  const [rows] = await pool.execute(
    `${contractListSelect}
     WHERE ct.usuario_id = ?
     ORDER BY ct.data DESC, ct.id DESC`,
    [userId],
  );

  return rows.map(mapContract);
}

async function listForProvider(userId) {
  const [rows] = await pool.execute(
    `${contractListSelect}
     WHERE p.usuario_id = ?
     ORDER BY ct.data DESC, ct.id DESC`,
    [userId],
  );

  return rows.map(mapContract);
}

async function confirmConclusion(userId, contractId, wasAttended) {
  const connection = await pool.getConnection();
  let transactionStarted = false;

  try {
    await connection.beginTransaction();
    transactionStarted = true;

    const [rows] = await connection.execute(
      `SELECT
         ct.id,
         ct.usuario_id AS cliente_id,
         ct.status,
         ct.conclusao_confirmada_cliente_em AS cliente_confirmou_em,
         ct.conclusao_confirmada_prestador_em AS prestador_confirmou_em,
         p.usuario_id AS prestador_id
       FROM contratacoes ct
       INNER JOIN servicos s ON s.id = ct.servico_id
       INNER JOIN perfis_profissionais p ON p.id = s.perfil_id
       WHERE ct.id = ?
       LIMIT 1
       FOR UPDATE`,
      [contractId],
    );

    const contract = rows[0];
    if (!contract) {
      throw new AppError(404, 'Contratação não encontrada.');
    }

    const isClient = Number(contract.cliente_id) === Number(userId);
    const isProvider = Number(contract.prestador_id) === Number(userId);

    if (!isClient && !isProvider) {
      throw new AppError(404, 'Contratação não encontrada.');
    }

    if (contract.status === 'atendido' || contract.status === 'nao_atendido') {
      const requestedStatus = wasAttended ? 'atendido' : 'nao_atendido';
      if (contract.status !== requestedStatus) {
        throw new AppError(409, 'Esta contratação já foi finalizada com o status "' + contract.status + '".');
      }

      await connection.commit();
      transactionStarted = false;
      return mapConfirmation(contract);
    }

    if (contract.status !== 'contatado') {
      throw new AppError(409, 'O status desta contratação não permite confirmação.');
    }

    if (wasAttended) {
      const column = isClient
        ? 'conclusao_confirmada_cliente_em'
        : 'conclusao_confirmada_prestador_em';

      await connection.execute(
        `UPDATE contratacoes
         SET ${column} = COALESCE(${column}, CURRENT_TIMESTAMP)
         WHERE id = ? AND status = 'contatado'`,
        [contractId],
      );
    } else {
      await connection.execute(
        `UPDATE contratacoes
         SET status = 'nao_atendido'
         WHERE id = ? AND status = 'contatado'`,
        [contractId],
      );
    }

    const [updatedRows] = await connection.execute(
      `SELECT
         id,
         status,
         conclusao_confirmada_cliente_em AS cliente_confirmou_em,
         conclusao_confirmada_prestador_em AS prestador_confirmou_em
       FROM contratacoes
       WHERE id = ?
       LIMIT 1`,
      [contractId],
    );

    await connection.commit();
    transactionStarted = false;
    return mapConfirmation(updatedRows[0]);
  } catch (error) {
    if (transactionStarted) {
      try { await connection.rollback(); } catch { /* Preserva o erro original. */ }
    }
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = {
  confirmConclusion,
  createForClient,
  listForClient,
  listForProvider,
};
