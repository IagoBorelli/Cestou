const { z } = require('zod');

const purchaseItemCheckSchema = z.object({
  isPurchased: z.boolean(),
  brandName: z.string().trim().max(80).optional().nullable(),
  purchasedQuantity: z.coerce.number().positive('A quantidade deve ser maior que zero.').optional(),
  unitPrice: z.coerce.number().min(0, 'O preço não pode ser negativo.').optional(),
  discountType: z
    .enum(['NONE', 'PERCENTAGE', 'FIXED', 'BULK_QUANTITY', 'BUY_X_PAY_Y', 'PROMO_UNIT_PRICE'])
    .optional()
    .default('NONE'),
  discountValue: z.coerce.number().min(0).optional().nullable(),
  discountMeta: z.record(z.any()).optional().nullable(),
  notes: z.string().trim().max(250).optional().nullable(),
});

const finalizePurchaseSchema = z.object({
  shoppingListId: z.string().uuid('Lista inválida.'),
});

module.exports = { purchaseItemCheckSchema, finalizePurchaseSchema };