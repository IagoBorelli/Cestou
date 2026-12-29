const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const itemController = require('../controllers/itemController');

const router = express.Router();
router.use(authMiddleware);

router.put('/:id', itemController.update);
router.delete('/:id', itemController.remove);
router.put('/:id/purchase', itemController.togglePurchase);

module.exports = router;