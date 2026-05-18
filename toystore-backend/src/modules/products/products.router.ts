import { Router } from 'express';
import { productsController } from './products.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { adminMiddleware } from '../../middleware/admin.middleware';
import { uploadSingle } from '../../config/multer';

const router = Router();

// Public routes
router.get('/', productsController.listProducts.bind(productsController));
router.get('/suggestions', productsController.getSuggestions.bind(productsController));
router.get('/:id', productsController.getProduct.bind(productsController));

// Admin routes - require authentication and admin role
router.post('/', authMiddleware, adminMiddleware, productsController.createProduct.bind(productsController));
router.put('/:id', authMiddleware, adminMiddleware, productsController.updateProduct.bind(productsController));
router.delete('/:id', authMiddleware, adminMiddleware, productsController.deleteProduct.bind(productsController));

// Image upload route - admin only
router.post('/:id/images', 
  authMiddleware, 
  adminMiddleware, 
  uploadSingle, 
  productsController.uploadImage.bind(productsController)
);

export default router;