const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const listController = require('../controllers/listController');

const router = express.Router();
router.use(authMiddleware);

router.get('/', listController.index);
router.post('/', listController.create);
router.get('/:id', listController.show);
router.put('/:id', listController.update);
router.delete('/:id', listController.remove);
router.post('/:id/duplicate', listController.duplicate);
router.post('/:id/items', listController.addItem);

module.exports = router;