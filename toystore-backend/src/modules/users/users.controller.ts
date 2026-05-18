import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/database';
import { sendSuccess, sendError } from '../../utils/response';
import { z } from 'zod';

const updateStatusSchema = z.object({
  status: z.enum(['active', 'locked']),
});

export class UsersController {
  /**
   * GET /admin/users - List all users with pagination and search
   */
  async listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = req.query.page ? parseInt(req.query.page as string) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const search = req.query.search as string | undefined;

      const where: any = {
        role: 'user', // Only list regular users, not admins
      };

      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ];
      }

      const total = await prisma.user.count({ where });

      const users = await prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          status: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      });

      sendSuccess(
        res,
        {
          items: users,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
        'Lấy danh sách người dùng thành công'
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /admin/users/:id/status - Lock or unlock user account
   */
  async updateUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = parseInt(req.params.id as string);

      if (isNaN(userId)) {
        sendError(res, 400, 'Invalid user ID');
        return;
      }

      const validatedData = updateStatusSchema.parse(req.body);

      const user = await prisma.user.findUnique({ where: { id: userId } });

      if (!user) {
        sendError(res, 404, 'Người dùng không tồn tại');
        return;
      }

      // Prevent locking admin accounts
      if (user.role === 'admin') {
        sendError(res, 403, 'Không thể khóa tài khoản quản trị viên');
        return;
      }

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { status: validatedData.status },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          status: true,
          createdAt: true,
        },
      });

      const action = validatedData.status === 'locked' ? 'khóa' : 'mở khóa';
      sendSuccess(res, updatedUser, `${action} tài khoản thành công`);
    } catch (error) {
      if (error instanceof z.ZodError) {
        sendError(res, 400, error.errors[0].message);
        return;
      }
      next(error);
    }
  }
  /**
   * DELETE /admin/users/:id - Delete user account permanently
   */
  async deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = parseInt(req.params.id as string);

      if (isNaN(userId)) {
        sendError(res, 400, 'Invalid user ID');
        return;
      }

      const user = await prisma.user.findUnique({ where: { id: userId } });

      if (!user) {
        sendError(res, 404, 'Người dùng không tồn tại');
        return;
      }

      if (user.role === 'admin') {
        sendError(res, 403, 'Không thể xóa tài khoản quản trị viên');
        return;
      }

      // Cascade delete: xóa tất cả dữ liệu liên quan
      await prisma.$transaction(async (tx) => {
        // Xóa reviews
        await tx.reviewImage.deleteMany({ where: { review: { userId } } });
        await tx.review.deleteMany({ where: { userId } });
        // Xóa wishlist
        await tx.wishlistItem.deleteMany({ where: { wishlist: { userId } } });
        await tx.wishlist.deleteMany({ where: { userId } });
        // Xóa cart
        await tx.cartItem.deleteMany({ where: { cart: { userId } } });
        await tx.cart.deleteMany({ where: { userId } });
        // Xóa orders (giữ lại payment records, chỉ xóa order items)
        await tx.orderItem.deleteMany({ where: { order: { userId } } });
        await tx.payment.deleteMany({ where: { order: { userId } } });
        await tx.order.deleteMany({ where: { userId } });
        // Xóa user
        await tx.user.delete({ where: { id: userId } });
      });

      sendSuccess(res, null, 'Xóa tài khoản thành công');
    } catch (error) {
      next(error);
    }
  }
}

export const usersController = new UsersController();
