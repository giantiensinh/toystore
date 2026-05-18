import { Request, Response, NextFunction } from 'express';
import { categoriesService } from './categories.service';
import { sendSuccess, sendError } from '../../utils/response';
import { AuthRequest } from '../../middleware/auth.middleware';
import {
  createCategorySchema,
  updateCategorySchema,
} from './categories.validation';
import { z } from 'zod';

/**
 * Categories Controller
 * Handles HTTP requests for category management
 */

export class CategoriesController {
  /**
   * Get all categories
   * GET /categories
   */
  async getAllCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await categoriesService.getAllCategories();

      sendSuccess(res, categories, 'Lấy danh sách danh mục thành công');
    } catch (error) {
      if ((error as any).statusCode) {
        sendError(res, (error as any).statusCode, (error as any).message);
        return;
      }

      next(error);
    }
  }

  /**
   * Get category by ID
   * GET /categories/:id
   */
  async getCategoryById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const idParam = req.params.id;
      const id = parseInt(Array.isArray(idParam) ? idParam[0] : idParam);

      if (isNaN(id)) {
        sendError(res, 400, 'ID danh mục không hợp lệ');
        return;
      }

      const category = await categoriesService.getCategoryById(id);

      sendSuccess(res, category, 'Lấy thông tin danh mục thành công');
    } catch (error) {
      if ((error as any).statusCode) {
        sendError(res, (error as any).statusCode, (error as any).message);
        return;
      }

      next(error);
    }
  }

  /**
   * Create a new category
   * POST /categories
   */
  async createCategory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      // Validate request body
      const validatedData = createCategorySchema.parse(req.body);

      // Call service
      const category = await categoriesService.createCategory(validatedData);

      sendSuccess(res, category, 'Tạo danh mục thành công', 201);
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
   * Update category
   * PUT /categories/:id
   */
  async updateCategory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const idParam = req.params.id;
      const id = parseInt(Array.isArray(idParam) ? idParam[0] : idParam);

      if (isNaN(id)) {
        sendError(res, 400, 'ID danh mục không hợp lệ');
        return;
      }

      // Validate request body
      const validatedData = updateCategorySchema.parse(req.body);

      // Call service
      const category = await categoriesService.updateCategory(id, validatedData);

      sendSuccess(res, category, 'Cập nhật danh mục thành công');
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
   * Delete category
   * DELETE /categories/:id
   */
  async deleteCategory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const idParam = req.params.id;
      const id = parseInt(Array.isArray(idParam) ? idParam[0] : idParam);

      if (isNaN(id)) {
        sendError(res, 400, 'ID danh mục không hợp lệ');
        return;
      }

      const result = await categoriesService.deleteCategory(id);

      sendSuccess(res, null, result.message);
    } catch (error) {
      if ((error as any).statusCode) {
        sendError(res, (error as any).statusCode, (error as any).message);
        return;
      }

      next(error);
    }
  }
}

export const categoriesController = new CategoriesController();