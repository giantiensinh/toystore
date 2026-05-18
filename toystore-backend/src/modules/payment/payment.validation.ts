import { z } from 'zod';

/**
 * Payment Validation Schemas
 */

export const processPaymentSchema = z.object({
  orderId: z.number().int().positive('Order ID must be a positive integer'),
});

export type ProcessPaymentRequest = z.infer<typeof processPaymentSchema>;
