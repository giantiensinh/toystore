import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';
import { sendError } from '../utils/response';

/**
 * Admin authorization middleware
 * Checks if authenticated user has admin role
 * Must be used after authMiddleware
 */
export const adminMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  // Check if user is attached (should be done by authMiddleware)
  if (!req.user) {
    sendError(res, 401, 'Authentication required');
    return;
  }

  // Check if user has admin role
  if (req.user.role !== 'admin') {
    sendError(res, 403, 'Access denied. Admin privileges required.');
    return;
  }

  next();
};
