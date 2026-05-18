import { Response } from 'express';
import { cartService } from './cart.service';
import { sendSuccess, sendError } from '../../utils/response';
import {
  cartItemSchema,
  updateCartItemSchema,
  productIdParamSchema,
  CartItemRequest,
  UpdateCartItemRequest,
} from './cart.validation';
import { AuthRequest } from '../../middleware/auth.middleware';

export class CartController {
  /**
   * GET /cart - Get current cart (User only)
   */
  async getCart(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      const cart = await cartService.getCart(userId);

      if (!cart) {
        // Return empty cart
        sendSuccess(res, {
          id: 0,
          userId,
          items: [],
          total: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        }, 'Cart retrieved successfully');
        return;
      }

      sendSuccess(res, cart, 'Cart retrieved successfully');
    } catch (error) {
      console.error('Error getting cart:', error);
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * POST /cart/items - Add product to cart (User only)
   */
  async addItem(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      // Validate request body
      const bodyValidation = cartItemSchema.safeParse(req.body);

      if (!bodyValidation.success) {
        sendError(res, 400, 'Invalid request data', bodyValidation.error.errors);
        return;
      }

      const { productId, quantity }: CartItemRequest = bodyValidation.data;

      const cart = await cartService.addItem(userId, productId, quantity);

      sendSuccess(res, cart, 'Item added to cart successfully', 201);
    } catch (error) {
      console.error('Error adding item to cart:', error);

      if (error instanceof Error) {
        if (error.message === 'Product not found') {
          sendError(res, 404, error.message);
          return;
        }
        if (error.message === 'Số lượng vượt quá tồn kho') {
          sendError(res, 400, error.message);
          return;
        }
      }

      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * PUT /cart/items/:productId - Update item quantity (User only)
   */
  async updateItem(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      // Validate product ID parameter
      const paramValidation = productIdParamSchema.safeParse(req.params);

      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      // Validate request body
      const bodyValidation = updateCartItemSchema.safeParse(req.body);

      if (!bodyValidation.success) {
        sendError(res, 400, 'Invalid request data', bodyValidation.error.errors);
        return;
      }

      const { productId } = paramValidation.data;
      const { quantity }: UpdateCartItemRequest = bodyValidation.data;

      const cart = await cartService.updateItem(userId, productId, quantity);

      sendSuccess(res, cart, 'Item updated successfully');
    } catch (error) {
      console.error('Error updating cart item:', error);

      if (error instanceof Error) {
        if (error.message === 'Cart not found' || error.message === 'Item not found in cart') {
          sendError(res, 404, error.message);
          return;
        }
        if (error.message === 'Product not found') {
          sendError(res, 404, error.message);
          return;
        }
        if (error.message === 'Số lượng vượt quá tồn kho') {
          sendError(res, 400, error.message);
          return;
        }
      }

      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * DELETE /cart/items/:productId - Remove product from cart (User only)
   */
  async removeItem(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      // Validate product ID parameter
      const paramValidation = productIdParamSchema.safeParse(req.params);

      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const { productId } = paramValidation.data;

      const cart = await cartService.removeItem(userId, productId);

      sendSuccess(res, cart, 'Item removed from cart successfully');
    } catch (error) {
      console.error('Error removing cart item:', error);

      if (error instanceof Error) {
        if (error.message === 'Cart not found' || error.message === 'Item not found in cart') {
          sendError(res, 404, error.message);
          return;
        }
      }

      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * DELETE /cart - Clear entire cart (User only)
   */
  async clearCart(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      const cart = await cartService.clearCart(userId);

      sendSuccess(res, cart, 'Cart cleared successfully');
    } catch (error) {
      console.error('Error clearing cart:', error);

      if (error instanceof Error) {
        if (error.message === 'Cart not found') {
          sendError(res, 404, error.message);
          return;
        }
      }

      sendError(res, 500, 'Internal server error');
    }
  }
}

export const cartController = new CartController();
