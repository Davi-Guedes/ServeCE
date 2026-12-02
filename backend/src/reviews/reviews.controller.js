const reviewsService = require('./reviews.service');

async function create(req, res) {
  const review = await reviewsService.create(req.user.id, req.validatedBody);
  return res.status(201).json({ review });
}

module.exports = { create };
