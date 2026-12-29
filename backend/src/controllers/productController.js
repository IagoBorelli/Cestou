const prisma = require('../config/prisma');
const { createProductSchema } = require('../validators/listValidator');

async function index(req, res, next) {
  try {
    const { favorite, search } = req.query;
    const where = { userId: req.user.id };

    if (favorite === 'true') where.isFavorite = true;
    if (search) {
      where.name = { contains: String(search).trim(), mode: 'insensitive' };
    }

    const products = await prisma.product.findMany({
      where,
      include: { category: true },
      orderBy: [{ isFavorite: 'desc' }, { name: 'asc' }],
    });

    return res.json({ success: true, data: { products } });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = createProductSchema.parse(req.body);
    const product = await prisma.product.create({
      data: { ...data, userId: req.user.id },
      include: { category: true },
    });
    return res.status(201).json({ success: true, data: { product } });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const data = createProductSchema.partial().parse(req.body);

    const existing = await prisma.product.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Produto não encontrado.' });
    }

    const product = await prisma.product.update({
      where: { id },
      data,
      include: { category: true },
    });
    return res.json({ success: true, data: { product } });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;
    const existing = await prisma.product.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Produto não encontrado.' });
    }

    await prisma.product.delete({ where: { id } });
    return res.json({ success: true, message: 'Produto removido.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, create, update, remove };