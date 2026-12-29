function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/**
 * Calcula subtotal, desconto e total final de um item.
 * Suporta os 5 tipos de promoção + NONE.
 */
function calculateItemTotals({
  quantity,
  unitPrice,
  discountType = 'NONE',
  discountValue = 0,
  discountMeta = {},
}) {
  const qty = Number(quantity) || 0;
  const price = Number(unitPrice) || 0;
  const val = Number(discountValue) || 0;
  const meta = discountMeta || {};

  if (qty <= 0 || price < 0) {
    return { subtotal: 0, discountAmount: 0, totalPrice: 0 };
  }

  const subtotal = roundMoney(qty * price);
  let discountAmount = 0;

  switch (discountType) {
    case 'PERCENTAGE': {
      const pct = Math.min(Math.max(val, 0), 100);
      discountAmount = roundMoney(subtotal * (pct / 100));
      break;
    }

    case 'FIXED': {
      discountAmount = roundMoney(Math.max(val, 0));
      break;
    }

    case 'BULK_QUANTITY': {
      // Desconto em R$ aplicado ao atingir quantidade mínima (ex: >= 3 un ganha R$ 5,00)
      const minQty = Number(meta.minQty) || 0;
      if (minQty > 0 && qty >= minQty) {
        discountAmount = roundMoney(Math.max(val, 0));
      }
      break;
    }

    case 'BUY_X_PAY_Y': {
      // Ex: Leve 3, Pague 2 -> a cada grupo de 3, 1 unidade sai grátis
      const buyQty = Math.floor(Number(meta.buyQty) || 0);
      const payQty = Math.floor(Number(meta.payQty) || 0);
      if (buyQty > 0 && payQty >= 0 && payQty < buyQty) {
        const groups = Math.floor(qty / buyQty);
        const freeUnits = groups * (buyQty - payQty);
        discountAmount = roundMoney(freeUnits * price);
      }
      break;
    }

    case 'PROMO_UNIT_PRICE': {
      // Preço promocional por unidade ao atingir quantidade mínima
      const minQty = Number(meta.minQty) || 0;
      const promoUnitPrice = Number(meta.promoUnitPrice);
      if (minQty > 0 && qty >= minQty && Number.isFinite(promoUnitPrice) && promoUnitPrice >= 0 && promoUnitPrice < price) {
        const promoTotal = roundMoney(qty * promoUnitPrice);
        discountAmount = roundMoney(subtotal - promoTotal);
      }
      break;
    }

    case 'NONE':
    default:
      discountAmount = 0;
      break;
  }

  // Garante que o desconto nunca ultrapasse o subtotal
  discountAmount = Math.min(discountAmount, subtotal);
  const totalPrice = roundMoney(subtotal - discountAmount);

  return { subtotal, discountAmount, totalPrice };
}

module.exports = { calculateItemTotals, roundMoney };