const contractsService = require('./contracts.service');

async function create(req, res) {
  const contract = await contractsService.create(req.user.id, req.validatedBody);
  return res.status(201).json({ contract });
}

module.exports = { create };
