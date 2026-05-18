import { Router } from 'express';
import { cartController } from './cart.controller';
import { authMiddleware } from '../../middleware/auth.middleware';

const router = Router();

// All cart routes require authentication
router.use(authMiddleware);

// Cart routes
router.get('/', cartController.getCart.bind(cartController));
router.post('/items', cartController.addItem.bind(cartController));
router.put('/items/:productId', cartController.updateItem.bind(cartController));
router.delete('/items/:productId', cartController.removeItem.bind(cartController));
router.delete('/', cartController.clearCart.bind(cartController));

export default router;
