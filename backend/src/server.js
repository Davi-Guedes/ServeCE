const { loadEnv, getJwtSecret } = require('./config/env');

loadEnv();
getJwtSecret();

const app = require('./app');
const { pool, checkDatabaseConnection } = require('./config/database');
const port = Number(process.env.PORT || 3000);
let server;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT deve ser uma porta válida entre 1 e 65535.');
}

async function start() {
  await checkDatabaseConnection();
  server = app.listen(port, () => {
    console.log(`ServeCE API ouvindo na porta ${port}.`);
  });
}

function shutdown() {
  if (!server) {
    return;
  }

  server.close(() => {
    pool.end().catch((error) => {
      console.error('Erro ao encerrar pool MySQL.', {
        code: error.code || 'DATABASE_SHUTDOWN_ERROR',
      });
      process.exitCode = 1;
    });
  });
}

start().catch(async (error) => {
  console.error('Não foi possível iniciar a API.', {
    code: error.code || 'STARTUP_ERROR',
  });
  await pool.end();
  process.exitCode = 1;
});

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
