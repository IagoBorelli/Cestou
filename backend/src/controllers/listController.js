const prisma = require('../config/prisma');
const {
  createListSchema,
  updateListSchema,
  addListItemSchema,
} = require('../validators/listValidator');

async function index(req, res, next) {
  try {
    const lists = await prisma.shoppingList.findMany({
      where: { userId: req.user.id },
      include: {
        _count: { select: { items: true } },
        items: { select: { isPurchased: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const formatted = lists.map((list) => {
      const purchasedCount = list.items.filter((i) => i.isPurchased).length;
      const { items, _count, ...rest } = list;
      return {
        ...rest,
        totalItems: _count.items,
        purchasedItems: purchasedCount,
      };
    });

    return res.json({ success: true, data: { lists: formatted } });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const data = createListSchema.parse(req.body);
    const list = await prisma.shoppingList.create({
      data: { ...data, userId: req.user.id },
    });
    return res.status(201).json({ success: true, data: { list } });
  } catch (err) {
    next(err);
  }
}

async function show(req, res, next) {
  try {
    const list = await prisma.shoppingList.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        items: {
          include: {
            product: { include: { category: true } },
            brand: true,
          },
          orderBy: [{ isPurchased: 'asc' }, { createdAt: 'desc' }],
        },
      },
    });

    if (!list) {
      return res.status(404).json({ success: false, message: 'Lista não encontrada.' });
    }

    return res.json({ success: true, data: { list } });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const data = updateListSchema.parse(req.body);
    const existing = await prisma.shoppingList.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Lista não encontrada.' });
    }

    const list = await prisma.shoppingList.update({
      where: { id: existing.id },
      data,
    });
    return res.json({ success: true, data: { list } });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const existing = await prisma.shoppingList.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Lista não encontrada.' });
    }

    await prisma.shoppingList.delete({ where: { id: existing.id } });
    return res.json({ success: true, message: 'Lista excluída.' });
  } catch (err) {
    next(err);
  }
}

async function duplicate(req, res, next) {
  try {
    const original = await prisma.shoppingList.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { items: true },
    });

    if (!original) {
      return res.status(404).json({ success: false, message: 'Lista não encontrada.' });
    }

    const duplicated = await prisma.shoppingList.create({
      data: {
        userId: req.user.id,
        name: `${original.name} (Cópia)`,
        description: original.description,
        estimatedBudget: original.estimatedBudget,
        status: 'DRAFT',
        items: {
          create: original.items.map((item) => ({
            productId: item.productId,
            plannedQuantity: item.plannedQuantity,
            unit: item.unit,
            notes: item.notes,
          })),
        },
      },
    });

    return res.status(201).json({ success: true, data: { list: duplicated } });
  } catch (err) {
    next(err);
  }
}

async function addItem(req, res, next) {
  try {
    const list = await prisma.shoppingList.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!list) {
      return res.status(404).json({ success: false, message: 'Lista não encontrada.' });
    }

    const data = addListItemSchema.parse(req.body);
    let productId = data.productId;

    if (!productId) {
      const product = await prisma.product.upsert({
        where: {
          userId_name: {
            userId: req.user.id,
            name: data.productName,
          },
        },
        update: {
          categoryId: data.categoryId,
          defaultUnit: data.unit,
          ...(typeof data.isFavorite === 'boolean' ? { isFavorite: data.isFavorite } : {}),
        },
        create: {
          userId: req.user.id,
          name: data.productName,
          categoryId: data.categoryId,
          defaultUnit: data.unit,
          isFavorite: Boolean(data.isFavorite),
        },
      });
      productId = product.id;
    }

    const item = await prisma.shoppingListItem.create({
      data: {
        shoppingListId: list.id,
        productId,
        plannedQuantity: data.plannedQuantity,
        unit: data.unit,
        notes: data.notes || null,
      },
      include: {
        product: { include: { category: true } },
      },
    });

    return res.status(201).json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
}

module.exports = { index, create, show, update, remove, duplicate, addItem };