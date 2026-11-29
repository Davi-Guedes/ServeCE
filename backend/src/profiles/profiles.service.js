const AppError = require('../common/errors/app-error');
const profilesRepository = require('./profiles.repository');

async function create(userId, data) {
  const existingProfile = await profilesRepository.findByOwnerId(userId);
  if (existingProfile) {
    throw new AppError(409, 'Você já possui um perfil profissional.');
  }

  try {
    return await profilesRepository.createForOwner(userId, data);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'Você já possui um perfil profissional.');
    }

    throw error;
  }
}

async function getMine(userId) {
  const profile = await profilesRepository.findByOwnerId(userId);

  if (!profile) {
    throw new AppError(404, 'Perfil profissional não encontrado.');
  }

  return profile;
}

async function updateMine(userId, fields) {
  const profile = await profilesRepository.updateForOwner(userId, fields);

  if (!profile) {
    throw new AppError(404, 'Perfil profissional não encontrado.');
  }

  return profile;
}

async function getPublic(profileId) {
  const profile = await profilesRepository.findPublicProfile(profileId);

  if (!profile) {
    throw new AppError(404, 'Perfil profissional não encontrado.');
  }

  return profile;
}

module.exports = { create, getMine, getPublic, updateMine };
