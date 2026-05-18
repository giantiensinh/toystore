import { Router } from 'express';
import { ordersController } from './orders.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { adminMiddleware } from '../../middleware/admin.middleware';

const adminOrdersRouter = Router();

/**
 * Admin routes - require authentication and admin role
 * Mounted at /api/v1/admin/orders
 */
adminOrdersRouter.get('/', authMiddleware, adminMiddleware, ordersController.adminListOrders.bind(ordersController));
adminOrdersRouter.put('/:id/status', authMiddleware, adminMiddleware, ordersController.updateOrderStatus.bind(ordersController));
adminOrdersRouter.delete('/:id', authMiddleware, adminMiddleware, ordersController.deleteOrder.bind(ordersController));

export default adminOrdersRouter;
