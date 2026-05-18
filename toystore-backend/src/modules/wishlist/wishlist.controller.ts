import { Response } from 'express';
import { wishlistService } from './wishlist.service';
import { sendSuccess, sendError } from '../../utils/response';
import { productIdParamSchema } from './wishlist.validation';
import { AuthRequest } from '../../middleware/auth.middleware';

export class WishlistController {
  /**
   * GET /wishlist - Get current user's wishlist
   */
  async getWishlist(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user!.userId;
      const items = await wishlistService.getWishlist(userId);
      sendSuccess(res, items, 'Lấy danh sách yêu thích thành công');
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * POST /wishlist/:productId - Add item to wishlist
   */
  async addItem(req: AuthRequest, res: Response): Promise<void> {
    try {
      const paramValidation = productIdParamSchema.safeParse(req.params);
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const userId = req.user!.userId;
      const { productId } = paramValidation.data;
      await wishlistService.addItem(userId, productId);
      sendSuccess(res, null, 'Đã thêm vào danh sách yêu thích', 201);
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * DELETE /wishlist/:productId - Remove item from wishlist
   */
  async removeItem(req: AuthRequest, res: Response): Promise<void> {
    try {
      const paramValidation = productIdParamSchema.safeParse(req.params);
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const userId = req.user!.userId;
      const { productId } = paramValidation.data;
      await wishlistService.removeItem(userId, productId);
      sendSuccess(res, null, 'Đã xóa khỏi danh sách yêu thích');
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * GET /wishlist/check/:productId - Check if product is wishlisted
   */
  async checkItem(req: AuthRequest, res: Response): Promise<void> {
    try {
      const paramValidation = productIdParamSchema.safeParse(req.params);
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const userId = req.user!.userId;
      const { productId } = paramValidation.data;
      const result = await wishlistService.checkItem(userId, productId);
      sendSuccess(res, result, 'Kiểm tra danh sách yêu thích thành công');
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }
}

export const wishlistController = new WishlistController();
