const AppError = require('../errors/app-error');

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof AppError) {
    return res.status(error.status).json({ error: error.message });
  }

  if (error.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      error: 'O e-mail ou telefone informado já está cadastrado.',
    });
  }

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'O corpo da requisição não é um JSON válido.' });
  }

  console.error('Erro interno na API.', { code: error.code || 'INTERNAL_ERROR' });
  return res.status(500).json({ error: 'Erro interno do servidor.' });
}

module.exports = errorHandler;
