const contractsService = require('./contracts.service');

async function create(req, res) {
  const contract = await contractsService.create(req.user.id, req.validatedBody);
  return res.status(201).json({ contract });
}

async function listMine(req, res) {
  const contracts = await contractsService.listMine(req.user.id);
  return res.status(200).json({ contracts });
}

async function listReceived(req, res) {
  const contracts = await contractsService.listReceived(req.user.id);
  return res.status(200).json({ contracts });
}

async function confirmConclusion(req, res) {
  const contract = await contractsService.confirmConclusion(
    req.user.id,
    req.contractId,
    req.validatedBody.foi_atendido,
  );
  return res.status(200).json({ contract });
}

module.exports = {
  confirmConclusion,
  create,
  listMine,
  listReceived,
};
