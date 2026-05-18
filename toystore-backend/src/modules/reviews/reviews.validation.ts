import { z } from 'zod';

export const reviewParamsSchema = z.object({
  productId: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive('Product ID must be a positive integer')),
});

export const reviewWithIdParamsSchema = z.object({
  productId: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive('Product ID must be a positive integer')),
  reviewId: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive('Review ID must be a positive integer')),
});

export const createReviewSchema = z.object({
  rating: z.union([
    z.number().int().min(1).max(5),
    z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5')),
  ]),
  comment: z.string().min(10, 'Comment must be at least 10 characters'),
});

export const updateReviewSchema = z.object({
  rating: z.union([
    z.number().int().min(1).max(5),
    z.string().transform((val) => parseInt(val, 10)).pipe(z.number().int().min(1).max(5)),
  ]).optional(),
  comment: z.string().min(10, 'Comment must be at least 10 characters').optional(),
});

export const reviewQuerySchema = z.object({
  page: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive())
    .default('1'),
  limit: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().positive().max(100))
    .default('10'),
});

export type CreateReviewRequest = z.infer<typeof createReviewSchema>;
export type UpdateReviewRequest = z.infer<typeof updateReviewSchema>;
