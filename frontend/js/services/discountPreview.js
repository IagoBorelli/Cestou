function roundMoney(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function previewItemTotals({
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
    case 'PERCENTAGE':
      discountAmount = roundMoney(subtotal * (Math.min(Math.max(val, 0), 100) / 100));
      break;
    case 'FIXED':
      discountAmount = roundMoney(Math.max(val, 0));
      break;
    case 'BULK_QUANTITY':
      if (Number(meta.minQty) > 0 && qty >= Number(meta.minQty)) {
        discountAmount = roundMoney(Math.max(val, 0));
      }
      break;
    case 'BUY_X_PAY_Y': {
      const buyQty = Math.floor(Number(meta.buyQty) || 0);
      const payQty = Math.floor(Number(meta.payQty) || 0);
      if (buyQty > 0 && payQty >= 0 && payQty < buyQty) {
        discountAmount = roundMoney(Math.floor(qty / buyQty) * (buyQty - payQty) * price);
      }
      break;
    }
    case 'PROMO_UNIT_PRICE': {
      const minQty = Number(meta.minQty) || 0;
      const promoUnit = Number(meta.promoUnitPrice);
      if (minQty > 0 && qty >= minQty && Number.isFinite(promoUnit) && promoUnit >= 0 && promoUnit < price) {
        discountAmount = roundMoney(subtotal - roundMoney(qty * promoUnit));
      }
      break;
    }
    default:
      discountAmount = 0;
  }

  discountAmount = Math.min(discountAmount, subtotal);
  return {
    subtotal,
    discountAmount,
    totalPrice: roundMoney(subtotal - discountAmount),
  };
}