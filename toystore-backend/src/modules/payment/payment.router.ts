import { Router } from 'express';
import { paymentController } from './payment.controller';
import { authMiddleware } from '../../middleware/auth.middleware';

const router = Router();

/**
 * User routes - require authentication
 */
router.post('/mock', authMiddleware, paymentController.processMockPayment.bind(paymentController));

export default router;
