const prisma = require('../config/prisma');
const { finalizePurchaseSchema } = require('../validators/purchaseValidator');
const { calculateItemTotals, roundMoney } = require('../services/discountCalculator');

async function finalize(req, res, next) {
  try {
    const { shoppingListId } = finalizePurchaseSchema.parse(req.body);

    const list = await prisma.shoppingList.findFirst({
      where: { id: shoppingListId, userId: req.user.id },
      include: {
        items: {
          where: { isPurchased: true },
          include: {
            product: true,
            brand: true,
          },
        },
      },
    });

    if (!list) {
      return res.status(404).json({ success: false, message: 'Lista não encontrada.' });
    }

    if (!list.items.length) {
      return res.status(400).json({
        success: false,
        message: 'Marque pelo menos um produto como comprado antes de finalizar.',
      });
    }

    let purchaseSubtotal = 0;
    let purchaseDiscountTotal = 0;
    let purchaseFinalTotal = 0;

    const purchaseItemsData = list.items.map((item) => {
      const qty = Number(item.purchasedQuantity ?? item.plannedQuantity);
      const unitPrice = Number(item.unitPrice ?? 0);

      const { subtotal, discountAmount, totalPrice } = calculateItemTotals({
        quantity: qty,
        unitPrice,
        discountType: item.discountType,
        discountValue: item.discountValue ? Number(item.discountValue) : 0,
        discountMeta: item.discountMeta || {},
      });

      purchaseSubtotal = roundMoney(purchaseSubtotal + subtotal);
      purchaseDiscountTotal = roundMoney(purchaseDiscountTotal + discountAmount);
      purchaseFinalTotal = roundMoney(purchaseFinalTotal + totalPrice);

      return {
        productId: item.productId,
        brandId: item.brandId,
        categoryId: item.product.categoryId,
        productNameSnapshot: item.product.name,
        brandNameSnapshot: item.brand?.name || null,
        quantity: qty,
        unit: item.unit,
        unitPrice,
        discountType: item.discountType,
        discountValue: item.discountValue,
        discountMeta: item.discountMeta,
        subtotal,
        discountAmount,
        totalPrice,
      };
    });

    const purchase = await prisma.$transaction(async (tx) => {
      const created = await tx.purchase.create({
        data: {
          userId: req.user.id,
          shoppingListId: list.id,
          listNameSnapshot: list.name,
          estimatedBudgetSnapshot: list.estimatedBudget,
          itemCount: purchaseItemsData.length,
          subtotal: purchaseSubtotal,
          discountTotal: purchaseDiscountTotal,
          finalTotal: purchaseFinalTotal,
          items: {
            create: purchaseItemsData,
          },
        },
        include: { items: true },
      });

      await tx.shoppingList.update({
        where: { id: list.id },
        data: { status: 'COMPLETED' },
      });

      return created;
    });

    return res.status(201).json({
      success: true,
      message: 'Compra finalizada e salva no histórico!',
      data: { purchase },
    });
  } catch (err) {
    next(err);
  }
}

async function index(req, res, next) {
  try {
    const { month, year } = req.query;
    const where = { userId: req.user.id };

    if (year) {
      const y = Number(year);
      if (month) {
        const m = Number(month) - 1;
        where.purchaseDate = {
          gte: new Date(y, m, 1),
          lt: new Date(y, m + 1, 1),
        };
      } else {
        where.purchaseDate = {
          gte: new Date(y, 0, 1),
          lt: new Date(y + 1, 0, 1),
        };
      }
    }

    const purchases = await prisma.purchase.findMany({
      where,
      orderBy: { purchaseDate: 'desc' },
    });

    return res.json({ success: true, data: { purchases } });
  } catch (err) {
    next(err);
  }
}

async function show(req, res, next) {
  try {
    const purchase = await prisma.purchase.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: {
        items: {
          include: { category: true },
          orderBy: { productNameSnapshot: 'asc' },
        },
      },
    });

    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Compra não encontrada.' });
    }

    return res.json({ success: true, data: { purchase } });
  } catch (err) {
    next(err);
  }
}

async function duplicateToList(req, res, next) {
  try {
    const purchase = await prisma.purchase.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { items: true },
    });

    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Compra não encontrada.' });
    }

    const newList = await prisma.shoppingList.create({
      data: {
        userId: req.user.id,
        name: `${purchase.listNameSnapshot} (Nova)`,
        estimatedBudget: purchase.estimatedBudgetSnapshot,
        status: 'DRAFT',
        items: {
          create: purchase.items.map((item) => ({
            productId: item.productId,
            plannedQuantity: item.quantity,
            unit: item.unit,
          })),
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Nova lista criada a partir do histórico!',
      data: { list: newList },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { finalize, index, show, duplicateToList };