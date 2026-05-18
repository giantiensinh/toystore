import { Router } from 'express';
import { categoriesController } from './categories.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { adminMiddleware } from '../../middleware/admin.middleware';

/**
 * Categories Router
 * Defines routes for category management
 */

const router = Router();

// Public routes
router.get('/', categoriesController.getAllCategories.bind(categoriesController));
router.get('/:id', categoriesController.getCategoryById.bind(categoriesController));

// Admin-only routes (require authentication + admin role)
router.post('/', authMiddleware, adminMiddleware, categoriesController.createCategory.bind(categoriesController));
router.put('/:id', authMiddleware, adminMiddleware, categoriesController.updateCategory.bind(categoriesController));
router.delete('/:id', authMiddleware, adminMiddleware, categoriesController.deleteCategory.bind(categoriesController));

export default router;