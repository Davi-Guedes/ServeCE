const AppError = require('../common/errors/app-error');
const adminRepository = require('./admin.repository');

async function listCategories() {
  return adminRepository.listCategories();
}

async function createCategory(data) {
  try {
    return await adminRepository.createCategory(data.nome);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'Já existe uma categoria com esse nome.');
    }

    throw error;
  }
}

async function updateCategory(categoryId, fields) {
  try {
    const category = await adminRepository.updateCategory(categoryId, fields);
    if (!category) {
      throw new AppError(404, 'Categoria não encontrada.');
    }

    return category;
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'Já existe uma categoria com esse nome.');
    }

    throw error;
  }
}

async function deleteCategory(categoryId) {
  const category = await adminRepository.deactivateCategory(categoryId);
  if (!category) {
    throw new AppError(404, 'Categoria não encontrada.');
  }

  return category;
}

async function listUsers(filters) {
  return adminRepository.listUsers(filters);
}

async function updateUserStatus(adminId, userId, ativo) {
  if (adminId === userId) {
    throw new AppError(409, 'Você não pode bloquear a própria conta administrativa.');
  }

  const target = await adminRepository.findUserById(userId);
  if (!target) {
    throw new AppError(404, 'Usuário não encontrado.');
  }

  if (target.is_admin) {
    throw new AppError(409, 'A conta de outro administrador não pode ser bloqueada por este painel.');
  }

  return adminRepository.updateUserStatus(userId, ativo);
}

async function listServices(filters) {
  return adminRepository.listServices(filters);
}

async function updateServiceStatus(serviceId, status) {
  const service = await adminRepository.updateServiceStatus(serviceId, status);
  if (!service) {
    throw new AppError(404, 'Serviço não encontrado.');
  }

  return service;
}

async function getMetrics() {
  return adminRepository.getMetrics();
}

module.exports = {
  createCategory,
  deleteCategory,
  getMetrics,
  listCategories,
  listServices,
  listUsers,
  updateCategory,
  updateServiceStatus,
  updateUserStatus,
};
