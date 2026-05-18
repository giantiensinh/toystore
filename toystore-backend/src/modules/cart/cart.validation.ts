import { z } from 'zod';

/**
 * Validation schema for adding/updating cart items
 */
export const cartItemSchema = z.object({
  productId: z.number().int().positive('Product ID must be a positive integer'),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
});

/**
 * Validation schema for updating cart item quantity
 */
export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(0, 'Quantity must be non-negative'),
});

/**
 * Validation schema for product ID parameter
 */
export const productIdParamSchema = z.object({
  productId: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().positive('Product ID must be a positive integer')),
});

/**
 * Type definitions derived from schemas
 */
export type CartItemRequest = z.infer<typeof cartItemSchema>;
export type UpdateCartItemRequest = z.infer<typeof updateCartItemSchema>;
export type ProductIdParam = z.infer<typeof productIdParamSchema>;
