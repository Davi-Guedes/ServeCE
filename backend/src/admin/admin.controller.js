const adminService = require('./admin.service');

function getMe(req, res) {
  return res.status(200).json({ user: req.user });
}

async function getMetrics(req, res) {
  const metrics = await adminService.getMetrics();
  return res.status(200).json({ metrics });
}

async function listCategories(req, res) {
  const categories = await adminService.listCategories();
  return res.status(200).json({ categories });
}

async function createCategory(req, res) {
  const category = await adminService.createCategory(req.validatedBody);
  return res.status(201).json({ category });
}

async function updateCategory(req, res) {
  const category = await adminService.updateCategory(req.categoryId, req.validatedBody);
  return res.status(200).json({ category });
}

async function deleteCategory(req, res) {
  const category = await adminService.deleteCategory(req.categoryId);
  return res.status(200).json({ category });
}

async function listUsers(req, res) {
  const result = await adminService.listUsers(req.validatedQuery);
  return res.status(200).json({ users: result.rows, pagination: result.pagination });
}

async function updateUserStatus(req, res) {
  const user = await adminService.updateUserStatus(
    req.user.id,
    req.userId,
    req.validatedBody.ativo,
  );
  return res.status(200).json({ user });
}

async function listServices(req, res) {
  const result = await adminService.listServices(req.validatedQuery);
  return res.status(200).json({ services: result.rows, pagination: result.pagination });
}

async function updateServiceStatus(req, res) {
  const service = await adminService.updateServiceStatus(
    req.serviceId,
    req.validatedBody.status,
  );
  return res.status(200).json({ service });
}

module.exports = {
  createCategory,
  deleteCategory,
  getMe,
  getMetrics,
  listCategories,
  listServices,
  listUsers,
  updateCategory,
  updateServiceStatus,
  updateUserStatus,
};
