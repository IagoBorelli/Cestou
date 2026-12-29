const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const reportController = require('../controllers/reportController');

const router = express.Router();
router.use(authMiddleware);

router.get('/dashboard', reportController.dashboardSummary);
router.get('/expenses', reportController.expenses);
router.get('/price-history', reportController.priceHistory);
router.get('/brand-comparison', reportController.brandComparison);
router.get('/discounts', reportController.discounts);

module.exports = router;