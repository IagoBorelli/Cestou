const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const productController = require('../controllers/productController');

const router = express.Router();
router.use(authMiddleware);

router.get('/', productController.index);
router.post('/', productController.create);
router.put('/:id', productController.update);
router.delete('/:id', productController.remove);

module.exports = router;