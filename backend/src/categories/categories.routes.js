const express = require('express');
const categoriesController = require('./categories.controller');

const router = express.Router();

router.get('/', categoriesController.listActive);

module.exports = router;
