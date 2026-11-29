const express = require('express');
const requireAuth = require('../common/middlewares/require-auth');
const requireAdmin = require('../common/middlewares/require-admin');

const router = express.Router();

router.get('/me', requireAuth, requireAdmin, (req, res) => {
  res.status(200).json({ user: req.user });
});

module.exports = router;
