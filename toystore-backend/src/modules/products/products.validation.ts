import { z } from 'zod';

/**
 * Validation schema for creating a product
 */
export const createProductSchema = z.object({
  categoryId: z.number().int().positive('Category ID must be a positive integer'),
  name: z.string().min(1, 'Product name is required').max(255, 'Product name must be less than 255 characters'),
  description: z.string().optional(),
  price: z.number().positive('Price must be greater than 0'),
  stockQuantity: z.number().int().min(0, 'Stock quantity must be non-negative'),
});

/**
 * Validation schema for updating a product
 */
export const updateProductSchema = z.object({
  categoryId: z.number().int().positive('Category ID must be a positive integer').optional(),
  name: z.string().min(1, 'Product name is required').max(255, 'Product name must be less than 255 characters').optional(),
  description: z.string().optional(),
  price: z.number().positive('Price must be greater than 0').optional(),
  stockQuantity: z.number().int().min(0, 'Stock quantity must be non-negative').optional(),
});

/**
 * Validation schema for product list query parameters
 */
export const productListQuerySchema = z.object({
  categoryId: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().positive()).optional(),
  search: z.string().optional(),
  minPrice: z.string().transform((val) => parseFloat(val)).pipe(z.number().min(0)).optional(),
  maxPrice: z.string().transform((val) => parseFloat(val)).pipe(z.number().min(0)).optional(),
  page: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().positive()).default('1'),
  limit: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().positive().max(100)).default('20'),
});

/**
 * Validation schema for product ID parameter
 */
export const productIdSchema = z.object({
  id: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().positive('Product ID must be a positive integer')),
});

/**
 * Type definitions derived from schemas
 */
export type CreateProductRequest = z.infer<typeof createProductSchema>;
export type UpdateProductRequest = z.infer<typeof updateProductSchema>;
export type ProductListQuery = z.infer<typeof productListQuerySchema>;
export type ProductIdParam = z.infer<typeof productIdSchema>;