import { z } from 'zod';

export const productIdParamSchema = z.object({
  productId: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive('Product ID must be a positive integer')),
});

export type ProductIdParam = z.infer<typeof productIdParamSchema>;
