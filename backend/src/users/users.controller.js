const usersService = require('./users.service');

function getMe(req, res) {
  return res.status(200).json({ user: req.user });
}

async function updateMe(req, res) {
  const user = await usersService.updatePersonalData(req.user.id, req.validatedBody);
  return res.status(200).json({ user });
}

module.exports = { getMe, updateMe };
