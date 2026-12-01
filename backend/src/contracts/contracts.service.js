const contractsRepository = require('./contracts.repository');

async function create(userId, data) {
  return contractsRepository.createForClient(userId, data.service_id);
}

module.exports = { create };
