const profilesService = require('./profiles.service');

async function create(req, res) {
  const profile = await profilesService.create(req.user.id, req.validatedBody);
  return res.status(201).json({ profile });
}

async function getMine(req, res) {
  const profile = await profilesService.getMine(req.user.id);
  return res.status(200).json({ profile });
}

async function updateMine(req, res) {
  const profile = await profilesService.updateMine(req.user.id, req.validatedBody);
  return res.status(200).json({ profile });
}

async function getPublic(req, res) {
  const result = await profilesService.getPublic(req.profileId);
  return res.status(200).json(result);
}

module.exports = { create, getMine, getPublic, updateMine };
