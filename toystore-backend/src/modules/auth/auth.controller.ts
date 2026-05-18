import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { sendSuccess, sendError } from '../../utils/response';
import { AuthRequest } from '../../middleware/auth.middleware';
import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from './auth.validation';
import { z } from 'zod';

/**
 * Auth Controller
 * Handles HTTP requests for authentication and user profile
 */

export class AuthController {
  /**
   * Register a new user
   * POST /auth/register
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Validate request body
      const validatedData = registerSchema.parse(req.body);

      // Call service
      const result = await authService.register(validatedData);

      sendSuccess(res, result, 'Đăng ký thành công', 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        sendError(res, 400, error.errors[0].message);
        return;
      }

      if ((error as any).statusCode) {
        sendError(res, (error as any).statusCode, (error as any).message);
        return;
      }

      next(error);
    }
  }

  /**
   * Login user
   * POST /auth/login
   */
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Validate request body
      const validatedData = loginSchema.parse(req.body);

      // Call service
      const result = await authService.login(validatedData);

      sendSuccess(res, result, 'Đăng nhập thành công');
    } catch (error) {
      if (error instanceof z.ZodError) {
        sendError(res, 400, error.errors[0].message);
        return;
      }

      if ((error as any).statusCode) {
        sendError(res, (error as any).statusCode, (error as any).message);
        return;
      }

      next(error);
    }
  }

  /**
   * Get current user profile
   * GET /auth/me
   */
  async getMe(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      const user = await authService.getMe(req.user.userId);

      sendSuccess(res, user, 'Lấy thông tin thành công');
    } catch (error) {
      if ((error as any).statusCode) {
        sendError(res, (error as any).statusCode, (error as any).message);
        return;
      }

      next(error);
    }
  }

  /**
   * Update current user profile
   * PUT /auth/me
   */
  async updateMe(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      // Validate request body
      const validatedData = updateProfileSchema.parse(req.body);

      // Call service
      const user = await authService.updateMe(req.user.userId, validatedData);

      sendSuccess(res, user, 'Cập nhật thông tin thành công');
    } catch (error) {
      if (error instanceof z.ZodError) {
        sendError(res, 400, error.errors[0].message);
        return;
      }

      if ((error as any).statusCode) {
        sendError(res, (error as any).statusCode, (error as any).message);
        return;
      }

      next(error);
    }
  }

  /**
   * Change user password
   * PUT /auth/change-password
   */
  async changePassword(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      // Validate request body
      const validatedData = changePasswordSchema.parse(req.body);

      // Call service
      await authService.changePassword(req.user.userId, validatedData);

      sendSuccess(res, null, 'Đổi mật khẩu thành công');
    } catch (error) {
      if (error instanceof z.ZodError) {
        sendError(res, 400, error.errors[0].message);
        return;
      }

      if ((error as any).statusCode) {
        sendError(res, (error as any).statusCode, (error as any).message);
        return;
      }

      next(error);
    }
  }
}

export const authController = new AuthController();
