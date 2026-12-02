const AppError = require('../common/errors/app-error');
const servicesRepository = require('./services.repository');

const missingContactPhoneMessage =
  'Cadastre um telefone principal com DDD na sua conta antes de publicar ou reativar serviços.';

async function listPublic(filters) {
  return servicesRepository.listPublic(filters);
}

async function listMine(userId) {
  return servicesRepository.listMine(userId);
}

async function create(userId, data) {
  const profile = await servicesRepository.findProfileByOwnerId(userId);

  if (!profile) {
    throw new AppError(409, 'Crie um perfil profissional antes de cadastrar serviços.');
  }

  if (profile.status !== 'ativo') {
    throw new AppError(409, 'Ative seu perfil profissional antes de cadastrar serviços.');
  }

  await assertActiveCategory(data.categoria_id);
  await assertPhoneOwnership(data.telefone_id, userId);
  await assertContactPhone(userId, data.telefone_id);

  return servicesRepository.createForProfile(profile.id, data);
}

async function update(userId, serviceId, fields) {
  const existingService = await servicesRepository.findOwnedById(userId, serviceId);

  if (!existingService) {
    throw new AppError(404, 'Serviço não encontrado.');
  }

  if (fields.categoria_id !== undefined) {
    await assertActiveCategory(fields.categoria_id);
  }

  if (fields.telefone_id !== undefined) {
    await assertPhoneOwnership(fields.telefone_id, userId);
  }

  if (fields.status === 'ativo') {
    await assertContactPhone(userId, fields.telefone_id, serviceId);
  } else if (
    fields.status !== 'pausado' &&
    existingService.status === 'ativo' &&
    fields.telefone_id === null
  ) {
    await assertContactPhone(userId, null);
  }

  if (fields.status === 'ativo') {
    if (fields.categoria_id === undefined) {
      await assertActiveCategory(existingService.categoria.id);
    }

    const profile = await servicesRepository.findProfileByOwnerId(userId);
    if (profile?.status !== 'ativo') {
      throw new AppError(409, 'Ative seu perfil profissional antes de reativar serviços.');
    }
  }

  const service = await servicesRepository.updateOwned(userId, serviceId, fields);
  if (!service) {
    throw new AppError(404, 'Serviço não encontrado.');
  }

  return service;
}

async function remove(userId, serviceId) {
  const removed = await servicesRepository.removeOwned(userId, serviceId);

  if (!removed) {
    throw new AppError(404, 'Serviço não encontrado.');
  }
}

async function assertActiveCategory(categoryId) {
  if (!(await servicesRepository.isActiveCategory(categoryId))) {
    throw new AppError(400, 'A categoria informada não existe ou está inativa.');
  }
}

async function assertPhoneOwnership(phoneId, userId) {
  if (phoneId === undefined || phoneId === null) {
    return;
  }

  if (!(await servicesRepository.phoneBelongsToOwner(phoneId, userId))) {
    throw new AppError(400, 'O telefone informado não pertence à sua conta.');
  }
}

async function assertContactPhone(userId, phoneId, serviceId) {
  let hasContactPhone;

  if (phoneId !== undefined && phoneId !== null) {
    return;
  }
  if (phoneId === null || serviceId === undefined) {
    hasContactPhone = await servicesRepository.hasPrimaryPhone(userId);
  } else {
    hasContactPhone = await servicesRepository.hasContactPhoneForService(userId, serviceId);
  }

  if (!hasContactPhone) {
    throw new AppError(409, missingContactPhoneMessage);
  }
}

module.exports = { create, listMine, listPublic, remove, update };
