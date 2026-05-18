import { Request, Response } from 'express';
import { reviewsService } from './reviews.service';
import { sendSuccess, sendError } from '../../utils/response';
import {
  reviewParamsSchema,
  reviewWithIdParamsSchema,
  createReviewSchema,
  updateReviewSchema,
  reviewQuerySchema,
} from './reviews.validation';
import { AuthRequest } from '../../middleware/auth.middleware';

export class ReviewsController {
  /**
   * GET /products/:productId/reviews - Get paginated reviews (Public)
   */
  async getReviews(req: Request, res: Response): Promise<void> {
    try {
      const paramValidation = reviewParamsSchema.safeParse(req.params);
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const queryValidation = reviewQuerySchema.safeParse(req.query);
      if (!queryValidation.success) {
        sendError(res, 400, 'Invalid query parameters', queryValidation.error.errors);
        return;
      }

      const { productId } = paramValidation.data;
      const { page, limit } = queryValidation.data;
      const result = await reviewsService.getReviews(productId, page, limit);
      sendSuccess(res, result, 'Lấy đánh giá thành công');
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * POST /products/:productId/reviews - Create review (Auth)
   */
  async createReview(req: AuthRequest, res: Response): Promise<void> {
    try {
      const paramValidation = reviewParamsSchema.safeParse(req.params);
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const bodyValidation = createReviewSchema.safeParse(req.body);
      if (!bodyValidation.success) {
        sendError(res, 400, 'Invalid review data', bodyValidation.error.errors);
        return;
      }

      const userId = req.user!.userId;
      const { productId } = paramValidation.data;

      // Map uploaded files to image URLs
      const files = req.files as Express.Multer.File[] | undefined;
      const imageUrls = files?.map((f) => `/uploads/${f.filename}`) || [];

      const review = await reviewsService.createReview(userId, productId, {
        ...bodyValidation.data,
        imageUrls,
      });

      sendSuccess(res, review, 'Đánh giá đã được tạo thành công', 201);
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * PUT /products/:productId/reviews/:reviewId - Update review (Auth)
   */
  async updateReview(req: AuthRequest, res: Response): Promise<void> {
    try {
      const paramValidation = reviewWithIdParamsSchema.safeParse(req.params);
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid parameters', paramValidation.error.errors);
        return;
      }

      const bodyValidation = updateReviewSchema.safeParse(req.body);
      if (!bodyValidation.success) {
        sendError(res, 400, 'Invalid review data', bodyValidation.error.errors);
        return;
      }

      const userId = req.user!.userId;
      const { productId, reviewId } = paramValidation.data;
      const review = await reviewsService.updateReview(userId, productId, reviewId, bodyValidation.data);
      sendSuccess(res, review, 'Đánh giá đã được cập nhật thành công');
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * DELETE /products/:productId/reviews/:reviewId - Delete review (Auth)
   */
  async deleteReview(req: AuthRequest, res: Response): Promise<void> {
    try {
      const paramValidation = reviewWithIdParamsSchema.safeParse(req.params);
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid parameters', paramValidation.error.errors);
        return;
      }

      const userId = req.user!.userId;
      const { productId, reviewId } = paramValidation.data;
      await reviewsService.deleteReview(userId, productId, reviewId);
      sendSuccess(res, null, 'Đánh giá đã được xóa thành công');
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }
}

export const reviewsController = new ReviewsController();
