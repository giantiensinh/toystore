import { prisma as db } from '../../config/database';
import { Order, OrderItem, Product } from '@prisma/client';
import { toNumber } from '../../utils/decimal';

export interface OrderItemWithProduct extends OrderItem {
  product: Product;
}

export interface OrderWithItems extends Order {
  items: OrderItemWithProduct[];
}

export interface OrderResponse {
  id: number;
  userId: number;
  totalAmount: number;
  status: string;
  shippingAddress: string;
  createdAt: Date;
  updatedAt: Date;
  items: Array<{
    id: number;
    productId: number;
    quantity: number;
    unitPrice: number;
    product: {
      id: number;
      name: string;
    };
  }>;
}

export interface AdminOrderFilters {
  status?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

export interface PaginatedOrders {
  orders: OrderResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Valid order status transitions
const VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

export class OrdersService {
  /**
   * Create order from user's cart
   * - Get cart items
   * - Check stock availability
   * - Create Order with status "pending"
   * - Create OrderItems with unitPrice snapshot
   * - Return created order
   */
  async createOrder(userId: number, shippingAddress: string): Promise<OrderResponse> {
    // Get user's cart with items
    const cart = await db.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new Error('Cart is empty');
    }

    // Check stock availability for all items
    for (const cartItem of cart.items) {
      if (cartItem.quantity > cartItem.product.stockQuantity) {
        throw new Error(`Insufficient stock for product: ${cartItem.product.name}`);
      }
    }

    // Calculate total amount
    const totalAmount = cart.items.reduce((sum, item) => {
      return sum + Number(item.product.price) * item.quantity;
    }, 0);

    // Create order
    const order = await db.order.create({
      data: {
        userId,
        totalAmount,
        status: 'pending',
        shippingAddress,
      },
    });

    // Create order items with price snapshot
    const orderItems = await Promise.all(
      cart.items.map((cartItem) =>
        db.orderItem.create({
          data: {
            orderId: order.id,
            productId: cartItem.productId,
            quantity: cartItem.quantity,
            unitPrice: cartItem.product.price,
          },
        })
      )
    );

    // Return order with items
    return this.formatOrderResponse(order, orderItems, cart.items);
  }

  /**
   * Get user's orders sorted by createdAt DESC
   */
  async getUserOrders(userId: number, page: number = 1, limit: number = 20): Promise<PaginatedOrders> {
    // Get total count
    const total = await db.order.count({
      where: { userId },
    });

    // Get orders
    const orders = await db.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      orders: orders.map((order) => this.formatOrderResponse(order, order.items, order.items)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get order detail for user
   * Verify user owns the order
   */
  async getOrderDetail(userId: number, orderId: number): Promise<OrderResponse | null> {
    const order = await db.order.findFirst({
      where: {
        id: orderId,
        userId,
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return null;
    }

    return this.formatOrderResponse(order, order.items, order.items);
  }

  /**
   * Admin: List all orders with filters
   * Filter by status and time range
   */
  async adminListOrders(filters: AdminOrderFilters): Promise<PaginatedOrders> {
    const { status, startDate, endDate, page = 1, limit = 20 } = filters;

    // Build where clause
    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = startDate;
      }
      if (endDate) {
        where.createdAt.lte = endDate;
      }
    }

    // Get total count
    const total = await db.order.count({ where });

    // Get orders
    const orders = await db.order.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        payment: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      orders: orders.map((order) => ({
        ...this.formatOrderResponse(order, order.items, order.items),
        user: order.user,
        payment: order.payment,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Update order status
   * Validate transition is valid
   */
  async updateOrderStatus(orderId: number, newStatus: string): Promise<OrderResponse | null> {
    // Get current order
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      return null;
    }

    // Validate transition
    const validNextStatuses = VALID_TRANSITIONS[order.status] || [];
    if (!validNextStatuses.includes(newStatus)) {
      throw new Error(
        `Invalid status transition from ${order.status} to ${newStatus}. Valid transitions: ${validNextStatuses.join(', ')}`
      );
    }

    // Update order status
    const updatedOrder = await db.order.update({
      where: { id: orderId },
      data: {
        status: newStatus,
      },
    });

    return this.formatOrderResponse(updatedOrder, order.items, order.items);
  }

  /**
   * Format order response
   */
  private formatOrderResponse(
    order: Order,
    orderItems: OrderItem[],
    cartItems: any[]
  ): OrderResponse {
    return {
      id: order.id,
      userId: order.userId,
      totalAmount: toNumber(order.totalAmount),
      status: order.status,
      shippingAddress: order.shippingAddress,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      items: orderItems.map((item, index) => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: toNumber(item.unitPrice),
        product: {
          id: cartItems[index]?.product?.id || item.productId,
          name: cartItems[index]?.product?.name || 'Unknown',
        },
      })),
    };
  }

  /**
   * Get order by ID (admin use)
   */
  async getOrderById(orderId: number) {
    return db.order.findUnique({ where: { id: orderId } });
  }

  /**
   * Delete order and all related data
   */
  async deleteOrder(orderId: number): Promise<void> {
    await db.$transaction(async (tx) => {
      await tx.reviewImage.deleteMany({ where: { review: { id: -1 } } }); // no-op placeholder
      await tx.payment.deleteMany({ where: { orderId } });
      await tx.orderItem.deleteMany({ where: { orderId } });
      await tx.order.delete({ where: { id: orderId } });
    });
  }
}

export const ordersService = new OrdersService();
