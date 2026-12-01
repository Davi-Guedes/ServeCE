const AppError = require('../common/errors/app-error');
const usersRepository = require('./users.repository');

async function updatePersonalData(userId, data) {
  const user = await usersRepository.updatePersonalData(userId, data);

  if (!user) {
    throw new AppError(404, 'Usuário não encontrado.');
  }

  return user;
}

module.exports = { updatePersonalData };
