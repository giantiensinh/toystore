import { env } from '../config/env';

/**
 * Mock Payment Utility
 * Simulates payment processing with configurable delay
 */

export interface MockPaymentResult {
  transactionId: string;
  status: 'success' | 'failed';
  amount: number;
}

/**
 * Process mock payment
 * - Delays for MOCK_PAYMENT_DELAY milliseconds
 * - Creates transactionId = "MOCK-{timestamp}-{orderId}"
 * - Returns success result with amount
 *
 * @param orderId - Order ID
 * @param amount - Payment amount
 * @returns Mock payment result
 */
export async function processMockPayment(
  orderId: number,
  amount: number
): Promise<MockPaymentResult> {
  // Simulate payment processing delay
  await new Promise((resolve) => setTimeout(resolve, env.MOCK_PAYMENT_DELAY));

  // Create transaction ID with timestamp and order ID
  const timestamp = Date.now();
  const transactionId = `MOCK-${timestamp}-${orderId}`;

  return {
    transactionId,
    status: 'success',
    amount,
  };
}
