const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const categoryController = require('../controllers/categoryController');

const router = express.Router();
router.get('/', authMiddleware, categoryController.index);

module.exports = router;