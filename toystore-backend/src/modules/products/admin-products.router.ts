import { Router } from 'express';
import { productsController } from './products.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { adminMiddleware } from '../../middleware/admin.middleware';

const router = Router();

// Admin-only routes for products (including inactive products)
router.get('/', authMiddleware, adminMiddleware, productsController.listProductsForAdmin.bind(productsController));
router.get('/:id', authMiddleware, adminMiddleware, productsController.getProductForAdmin.bind(productsController));

export default router;