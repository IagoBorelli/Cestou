const { z } = require('zod');

const createListSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da lista.').max(100),
  description: z.string().trim().max(300).optional().nullable(),
  estimatedBudget: z
    .union([z.number(), z.string()])
    .optional()
    .nullable()
    .transform((val) => {
      if (val === '' || val === null || val === undefined) return null;
      const num = Number(val);
      return Number.isFinite(num) && num >= 0 ? num : NaN;
    })
    .refine((val) => val === null || !Number.isNaN(val), 'Orçamento inválido.'),
});

const updateListSchema = createListSchema.partial().extend({
  status: z.enum(['DRAFT', 'IN_PROGRESS', 'COMPLETED', 'ARCHIVED']).optional(),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do produto.').max(100),
  categoryId: z.string().uuid('Categoria inválida.'),
  defaultUnit: z.string().trim().min(1).max(20).default('un'),
  isFavorite: z.boolean().optional().default(false),
});

const addListItemSchema = z.object({
  productId: z.string().uuid().optional(),
  productName: z.string().trim().min(2).max(100).optional(),
  categoryId: z.string().uuid().optional(),
  plannedQuantity: z.coerce.number().positive('A quantidade deve ser maior que zero.'),
  unit: z.string().trim().min(1).max(20).default('un'),
  notes: z.string().trim().max(250).optional().nullable(),
  isFavorite: z.boolean().optional(),
}).refine((data) => data.productId || (data.productName && data.categoryId), {
  message: 'Informe um produto existente ou o nome e a categoria do novo produto.',
});

const updateListItemSchema = z.object({
  plannedQuantity: z.coerce.number().positive().optional(),
  unit: z.string().trim().min(1).max(20).optional(),
  notes: z.string().trim().max(250).optional().nullable(),
});

module.exports = {
  createListSchema,
  updateListSchema,
  createProductSchema,
  addListItemSchema,
  updateListItemSchema,
};