const reviewsRepository = require('./reviews.repository');

async function create(userId, data) {
  return reviewsRepository.createForClient(userId, data);
}

module.exports = { create };
