import { z } from 'zod';

/**
 * Zod validation schemas for Categories module
 */

export const createCategorySchema = z.object({
  name: z.string().min(1, 'Tên danh mục không được để trống'),
  description: z.string().optional(),
  imageUrl: z.string().url('URL hình ảnh không hợp lệ').optional(),
});

export const updateCategorySchema = z.object({
  name: z.string().min(1, 'Tên danh mục không được để trống').optional(),
  description: z.string().optional(),
  imageUrl: z.string().url('URL hình ảnh không hợp lệ').optional(),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;