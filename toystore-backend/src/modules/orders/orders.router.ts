import { Router } from 'express';
import { ordersController } from './orders.controller';
import { authMiddleware } from '../../middleware/auth.middleware';

const router = Router();

/**
 * User routes - require authentication
 */
router.post('/', authMiddleware, ordersController.createOrder.bind(ordersController));
router.get('/', authMiddleware, ordersController.getUserOrders.bind(ordersController));
router.get('/:id', authMiddleware, ordersController.getOrderDetail.bind(ordersController));
router.patch('/:id/cancel', authMiddleware, ordersController.cancelOrder.bind(ordersController));

export default router;
