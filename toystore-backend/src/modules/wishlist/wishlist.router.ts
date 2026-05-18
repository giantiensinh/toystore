import { Router } from 'express';
import { wishlistController } from './wishlist.controller';
import { authMiddleware } from '../../middleware/auth.middleware';

const router = Router();

// All wishlist routes require authentication
router.use(authMiddleware);

// GET /check/:productId must be BEFORE /:productId to avoid route conflict
router.get('/check/:productId', wishlistController.checkItem.bind(wishlistController));

router.get('/', wishlistController.getWishlist.bind(wishlistController));
router.post('/:productId', wishlistController.addItem.bind(wishlistController));
router.delete('/:productId', wishlistController.removeItem.bind(wishlistController));

export default router;
