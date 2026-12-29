const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const purchaseController = require('../controllers/purchaseController');

const router = express.Router();
router.use(authMiddleware);

router.get('/', purchaseController.index);
router.get('/:id', purchaseController.show);
router.post('/finalize', purchaseController.finalize);
router.post('/:id/duplicate', purchaseController.duplicateToList);

module.exports = router;