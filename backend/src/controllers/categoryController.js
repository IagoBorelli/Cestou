const prisma = require('../config/prisma');

async function index(req, res, next) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
    return res.json({ success: true, data: { categories } });
  } catch (err) {
    next(err);
  }
}

module.exports = { index };