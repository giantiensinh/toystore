import { Request, Response, NextFunction } from 'express';
import { paymentService } from './payment.service';
import { sendSuccess, sendError } from '../../utils/response';
import { AuthRequest } from '../../middleware/auth.middleware';
import { processPaymentSchema } from './payment.validation';
import { z } from 'zod';

/**
 * Payment Controller
 * Handles HTTP requests for payment processing
 */

export class PaymentController {
  /**
   * Process mock payment for an order
   * POST /payment/mock
   *
   * Implements 10 second timeout - if exceeded return error
   */
  async processMockPayment(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      // Validate request body
      const validatedData = processPaymentSchema.parse(req.body);

      // Create timeout promise (10 seconds)
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error('Payment processing timeout - exceeded 10 seconds'));
        }, 10000);
      });

      // Race between payment processing and timeout
      const paymentResult = await Promise.race([
        paymentService.processPayment(req.user.userId, validatedData.orderId),
        timeoutPromise,
      ]);

      sendSuccess(res, paymentResult, 'Thanh toán thành công', 200);
    } catch (error) {
      if (error instanceof z.ZodError) {
        sendError(res, 400, error.errors[0].message);
        return;
      }

      if (error instanceof Error) {
        if (error.message.includes('timeout')) {
          sendError(res, 504, error.message);
          return;
        }
        sendError(res, 400, error.message);
        return;
      }

      next(error);
    }
  }
}

export const paymentController = new PaymentController();
