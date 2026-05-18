import { z } from 'zod';

export const createOrderSchema = z.object({
  shippingAddress: z.string().min(5, 'Shipping address must be at least 5 characters'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled']),
});
