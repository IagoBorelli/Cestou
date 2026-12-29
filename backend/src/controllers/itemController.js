const prisma = require('../config/prisma');
const { updateListItemSchema } = require('../validators/listValidator');
const { purchaseItemCheckSchema } = require('../validators/purchaseValidator');
const { calculateItemTotals } = require('../services/discountCalculator');

async function update(req, res, next) {
  try {
    const data = updateListItemSchema.parse(req.body);

    const existing = await prisma.shoppingListItem.findFirst({
      where: {
        id: req.params.id,
        shoppingList: { userId: req.user.id },
      },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Item não encontrado.' });
    }

    const item = await prisma.shoppingListItem.update({
      where: { id: existing.id },
      data,
      include: { product: { include: { category: true } } },
    });

    return res.json({ success: true, data: { item } });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const existing = await prisma.shoppingListItem.findFirst({
      where: {
        id: req.params.id,
        shoppingList: { userId: req.user.id },
      },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Item não encontrado.' });
    }

    await prisma.shoppingListItem.delete({ where: { id: existing.id } });
    return res.json({ success: true, message: 'Item removido da lista.' });
  } catch (err) {
    next(err);
  }
}

async function togglePurchase(req, res, next) {
  try {
    const data = purchaseItemCheckSchema.parse(req.body);

    const existing = await prisma.shoppingListItem.findFirst({
      where: {
        id: req.params.id,
        shoppingList: { userId: req.user.id },
      },
      include: { shoppingList: true },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Item não encontrado.' });
    }

    // Se estiver desmarcando o item, limpa os valores calculados da compra atual
    if (!data.isPurchased) {
      const updated = await prisma.shoppingListItem.update({
        where: { id: existing.id },
        data: {
          isPurchased: false,
          purchasedQuantity: null,
          unitPrice: null,
          brandId: null,
          discountType: 'NONE',
          discountValue: null,
          discountMeta: null,
          calculatedSubtotal: null,
          calculatedDiscount: null,
          calculatedTotal: null,
        },
        include: {
          product: { include: { category: true } },
          brand: true,
        },
      });
      return res.json({ success: true, data: { item: updated } });
    }

    if (data.unitPrice === undefined || data.unitPrice === null) {
      return res.status(400).json({ success: false, message: 'Informe o preço unitário do produto.' });
    }

    // Upsert de marca (se informada)
    let brandId = null;
    if (data.brandName && data.brandName.trim()) {
      const brand = await prisma.brand.upsert({
        where: {
          userId_name: {
            userId: req.user.id,
            name: data.brandName.trim(),
          },
        },
        update: {},
        create: {
          userId: req.user.id,
          name: data.brandName.trim(),
        },
      });
      brandId = brand.id;
    }

    const quantity = data.purchasedQuantity ?? Number(existing.plannedQuantity);
    const { subtotal, discountAmount, totalPrice } = calculateItemTotals({
      quantity,
      unitPrice: data.unitPrice,
      discountType: data.discountType,
      discountValue: data.discountValue,
      discountMeta: data.discountMeta,
    });

    // Atualiza o item e garante que a lista passe para IN_PROGRESS
    const [updatedItem] = await prisma.$transaction([
      prisma.shoppingListItem.update({
        where: { id: existing.id },
        data: {
          isPurchased: true,
          brandId,
          purchasedQuantity: quantity,
          unitPrice: data.unitPrice,
          discountType: data.discountType,
          discountValue: data.discountValue ?? null,
          discountMeta: data.discountMeta ?? null,
          calculatedSubtotal: subtotal,
          calculatedDiscount: discountAmount,
          calculatedTotal: totalPrice,
          notes: data.notes !== undefined ? data.notes : existing.notes,
        },
        include: {
          product: { include: { category: true } },
          brand: true,
        },
      }),
      ...(existing.shoppingList.status === 'DRAFT'
        ? [
            prisma.shoppingList.update({
              where: { id: existing.shoppingListId },
              data: { status: 'IN_PROGRESS' },
            }),
          ]
        : []),
    ]);

    return res.json({ success: true, data: { item: updatedItem } });
  } catch (err) {
    next(err);
  }
}

module.exports = { update, remove, togglePurchase };