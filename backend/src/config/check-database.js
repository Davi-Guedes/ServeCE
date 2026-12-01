const { pool, checkDatabaseConnection } = require('./database');

async function main() {
  try {
    await checkDatabaseConnection();
    console.log('Conexao com o MySQL estabelecida com sucesso.');
  } catch (error) {
    console.error('Nao foi possivel conectar ao MySQL:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
