const express = require('express');
const authMiddleware = require('../middlewares/authMiddleware');
const prisma = require('../config/prisma');

const router = express.Router();
router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    const brands = await prisma.brand.findMany({
      where: { userId: req.user.id },
      orderBy: { name: 'asc' },
    });
    return res.json({ success: true, data: { brands } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;