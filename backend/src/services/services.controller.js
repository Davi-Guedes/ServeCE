const servicesService = require('./services.service');

async function listPublic(req, res) {
  const services = await servicesService.listPublic(req.validatedQuery);
  return res.status(200).json({ services });
}

async function listMine(req, res) {
  const services = await servicesService.listMine(req.user.id);
  return res.status(200).json({ services });
}

async function create(req, res) {
  const service = await servicesService.create(req.user.id, req.validatedBody);
  return res.status(201).json({ service });
}

async function update(req, res) {
  const service = await servicesService.update(
    req.user.id,
    req.serviceId,
    req.validatedBody,
  );
  return res.status(200).json({ service });
}

async function remove(req, res) {
  await servicesService.remove(req.user.id, req.serviceId);
  return res.status(204).end();
}

module.exports = { create, listMine, listPublic, remove, update };
