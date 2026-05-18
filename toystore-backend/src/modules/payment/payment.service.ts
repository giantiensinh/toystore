import { prisma as db } from '../../config/database';
import { processMockPayment } from '../../utils/mock-payment';
import { cartService } from '../cart/cart.service';
import { toNumber } from '../../utils/decimal';

/**
 * Payment Service
 * Handles payment processing and order fulfillment
 */

export interface PaymentResponse {
  transactionId: string;
  status: 'success' | 'failed';
  amount: number;
}

export class PaymentService {
  /**
   * Process payment for an order
   * - Call mock payment service FIRST (before any DB writes)
   * - Wrap all post-payment DB operations in a transaction:
   *   - Update Payment.status = "success"
   *   - Update Order.status = "paid"
   *   - Reduce stockQuantity for each product (atomic decrement)
   * - Clear user's cart (outside transaction — non-critical)
   *
   * @param userId - User ID
   * @param orderId - Order ID
   * @returns Payment result
   */
  async processPayment(userId: number, orderId: number): Promise<PaymentResponse> {
    // Get order with items
    const order = await db.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (order.status !== 'pending') {
      throw new Error('Order is not in pending status');
    }

    // Call mock payment service BEFORE any DB writes
    // If payment fails here, no DB state has been modified — nothing to roll back
    const paymentResult = await processMockPayment(orderId, toNumber(order.totalAmount));

    if (paymentResult.status !== 'success') {
      throw new Error('Payment failed');
    }

    // Wrap all post-payment DB operations in a single transaction
    // If any operation fails, ALL changes are rolled back atomically
    await db.$transaction(async (tx) => {
      // Update Payment record
      await tx.payment.upsert({
        where: { orderId },
        create: {
          orderId,
          amount: order.totalAmount,
          method: 'mock',
          status: 'success',
          transactionId: paymentResult.transactionId,
        },
        update: {
          status: 'success',
          transactionId: paymentResult.transactionId,
        },
      });

      // Update Order status to "paid"
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'paid',
        },
      });

      // Reduce stock quantity for each product using atomic decrement
      // This avoids race conditions from read-modify-write patterns
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: { decrement: item.quantity },
          },
        });
      }
    });

    // Clear user's cart outside the transaction (non-critical, separate concern)
    await cartService.clearCart(userId);

    return paymentResult;
  }
}

export const paymentService = new PaymentService();
