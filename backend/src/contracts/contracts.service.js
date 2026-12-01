const contractsRepository = require('./contracts.repository');

async function create(userId, data) {
  return contractsRepository.createForClient(userId, data.service_id);
}

async function listMine(userId) {
  return contractsRepository.listForClient(userId);
}

async function listReceived(userId) {
  return contractsRepository.listForProvider(userId);
}

async function confirmConclusion(userId, contractId, wasAttended) {
  return contractsRepository.confirmConclusion(userId, contractId, wasAttended);
}

module.exports = {
  confirmConclusion,
  create,
  listMine,
  listReceived,
};
