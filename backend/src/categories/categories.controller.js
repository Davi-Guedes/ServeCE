const categoriesRepository = require('./categories.repository');

async function listActive(req, res) {
  const categories = await categoriesRepository.listActive();
  return res.status(200).json({ categories });
}

module.exports = { listActive };
