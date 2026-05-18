import { Router } from 'express';
import { authController } from './auth.controller';
import { authMiddleware } from '../../middleware/auth.middleware';

/**
 * Auth Router
 * Defines routes for authentication and user profile
 */

const router = Router();

// Public routes
router.post('/register', authController.register.bind(authController));
router.post('/login', authController.login.bind(authController));

// Protected routes (require authentication)
router.get('/me', authMiddleware, authController.getMe.bind(authController));
router.put('/me', authMiddleware, authController.updateMe.bind(authController));
router.put('/change-password', authMiddleware, authController.changePassword.bind(authController));

export default router;
