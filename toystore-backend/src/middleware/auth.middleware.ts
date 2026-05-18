import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { sendError } from '../utils/response';

/**
 * JWT payload interface
 */
export interface JwtPayload {
  userId: number;
  email: string;
  role: string;
}

/**
 * Extended Request interface with user property
 */
export interface AuthRequest extends Request {
  user?: JwtPayload;
}

/**
 * Authentication middleware
 * Verifies JWT token from Authorization header
 * Attaches decoded user data to req.user
 */
export const authMiddleware = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendError(res, 401, 'No token provided. Authorization header must be in format: Bearer <token>');
      return;
    }

    // Extract token
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    if (!token) {
      sendError(res, 401, 'No token provided');
      return;
    }

    // Verify token
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;

      // Attach user to request
      req.user = decoded;

      next();
    } catch (jwtError) {
      if (jwtError instanceof jwt.TokenExpiredError) {
        sendError(res, 401, 'Token has expired');
        return;
      }

      if (jwtError instanceof jwt.JsonWebTokenError) {
        sendError(res, 401, 'Invalid token');
        return;
      }

      throw jwtError;
    }
  } catch (error) {
    sendError(res, 401, 'Authentication failed');
  }
};
