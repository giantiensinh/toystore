import { Request, Response, NextFunction } from 'express';
import { ordersService } from './orders.service';
import { sendSuccess, sendError } from '../../utils/response';
import { AuthRequest } from '../../middleware/auth.middleware';
import { createOrderSchema, updateOrderStatusSchema } from './orders.validation';
import { z } from 'zod';

/**
 * Orders Controller
 * Handles HTTP requests for order management
 */

export class OrdersController {
  /**
   * Create order from cart
   * POST /orders
   */
  async createOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      // Validate request body
      const validatedData = createOrderSchema.parse(req.body);

      // Call service
      const order = await ordersService.createOrder(req.user.userId, validatedData.shippingAddress);

      sendSuccess(res, order, 'Tạo đơn hàng thành công', 201);
    } catch (error) {
      if (error instanceof z.ZodError) {
        sendError(res, 400, error.errors[0].message);
        return;
      }

      if (error instanceof Error) {
        sendError(res, 400, error.message);
        return;
      }

      next(error);
    }
  }

  /**
   * Get user's orders
   * GET /orders
   */
  async getUserOrders(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      const page = req.query.page ? parseInt(req.query.page as string) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;

      const result = await ordersService.getUserOrders(req.user.userId, page, limit);

      sendSuccess(res, result, 'Lấy danh sách đơn hàng thành công');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get order detail
   * GET /orders/:id
   */
  async getOrderDetail(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      const orderId = parseInt(req.params.id as string);

      if (isNaN(orderId)) {
        sendError(res, 400, 'Invalid order ID');
        return;
      }

      const order = await ordersService.getOrderDetail(req.user.userId, orderId);

      if (!order) {
        sendError(res, 404, 'Order not found');
        return;
      }

      sendSuccess(res, order, 'Lấy chi tiết đơn hàng thành công');
    } catch (error) {
      next(error);
    }
  }

  /**
   * User: Cancel own order
   * PATCH /orders/:id/cancel
   */
  async cancelOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 401, 'Unauthorized');
        return;
      }

      const orderId = parseInt(req.params.id as string);
      if (isNaN(orderId)) {
        sendError(res, 400, 'Invalid order ID');
        return;
      }

      // Verify user owns this order
      const order = await ordersService.getOrderDetail(req.user.userId, orderId);
      if (!order) {
        sendError(res, 404, 'Không tìm thấy đơn hàng');
        return;
      }

      // Only allow cancelling pending or paid orders
      if (!['pending', 'paid'].includes(order.status)) {
        sendError(res, 400, 'Chỉ có thể hủy đơn hàng ở trạng thái chờ xử lý hoặc đã thanh toán');
        return;
      }

      const updated = await ordersService.updateOrderStatus(orderId, 'cancelled');
      sendSuccess(res, updated, 'Hủy đơn hàng thành công');
    } catch (error) {
      if (error instanceof Error) {
        sendError(res, 400, error.message);
        return;
      }
      next(error);
    }
  }

  /**
   * Admin: List all orders
   * GET /admin/orders
   */
  async adminListOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = req.query.page ? parseInt(req.query.page as string) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const status = req.query.status as string | undefined;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const result = await ordersService.adminListOrders({
        status,
        startDate,
        endDate,
        page,
        limit,
      });

      sendSuccess(
        res,
        {
          items: result.orders,
          total: result.pagination.total,
          page: result.pagination.page,
          limit: result.pagination.limit,
          totalPages: result.pagination.totalPages,
        },
        'Lấy danh sách đơn hàng thành công'
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * Admin: Update order status
   * PUT /admin/orders/:id/status
   */
  async updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderId = parseInt(req.params.id as string);

      if (isNaN(orderId)) {
        sendError(res, 400, 'Invalid order ID');
        return;
      }

      // Validate request body
      const validatedData = updateOrderStatusSchema.parse(req.body);

      // Call service
      const order = await ordersService.updateOrderStatus(orderId, validatedData.status);

      if (!order) {
        sendError(res, 404, 'Order not found');
        return;
      }

      sendSuccess(res, order, 'Cập nhật trạng thái đơn hàng thành công');
    } catch (error) {
      if (error instanceof z.ZodError) {
        sendError(res, 400, error.errors[0].message);
        return;
      }

      if (error instanceof Error) {
        sendError(res, 400, error.message);
        return;
      }

      next(error);
    }
  }
  /**
   * Admin: Delete order (xóa lịch sử đơn hàng)
   * DELETE /admin/orders/:id
   */
  async deleteOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const orderId = parseInt(req.params.id as string);
      if (isNaN(orderId)) {
        sendError(res, 400, 'Invalid order ID');
        return;
      }

      const order = await ordersService.getOrderById(orderId);
      if (!order) {
        sendError(res, 404, 'Không tìm thấy đơn hàng');
        return;
      }

      // Chỉ cho phép xóa đơn đã giao hoặc đã hủy
      if (!['delivered', 'cancelled'].includes(order.status)) {
        sendError(res, 400, 'Chỉ có thể xóa đơn hàng đã giao hoặc đã hủy');
        return;
      }

      await ordersService.deleteOrder(orderId);
      sendSuccess(res, null, 'Xóa đơn hàng thành công');
    } catch (error) {
      next(error);
    }
  }
}

export const ordersController = new OrdersController();
