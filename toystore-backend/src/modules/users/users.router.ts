import { Router } from 'express';
import { usersController } from './users.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { adminMiddleware } from '../../middleware/admin.middleware';

const router = Router();

// All routes require admin authentication
router.get('/', authMiddleware, adminMiddleware, usersController.listUsers.bind(usersController));
router.put('/:id/status', authMiddleware, adminMiddleware, usersController.updateUserStatus.bind(usersController));
router.delete('/:id', authMiddleware, adminMiddleware, usersController.deleteUser.bind(usersController));

export default router;
