import { prisma as db } from '../../config/database';
import { toNumber } from '../../utils/decimal';

export interface RevenueByDay {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopProduct {
  productId: number;
  productName: string;
  categoryName: string | null;
  totalQuantity: number;
  totalRevenue: number;
}

export interface ReportSummary {
  totalOrders: number;
  totalRevenue: number;
  newUsers: number;
  averageOrderValue: number;
  startDate: string;
  endDate: string;
}

export class ReportsService {
  /**
   * Get revenue by day for a date range
   * Only includes orders with status "paid" or "delivered"
   */
  async getRevenue(startDate: Date, endDate: Date): Promise<RevenueByDay[]> {
    // Get all orders in date range with status paid or delivered
    const orders = await db.order.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: {
          in: ['paid', 'delivered'],
        },
      },
      select: {
        id: true,
        totalAmount: true,
        createdAt: true,
      },
    });

    // Group by date and sum revenue
    const revenueMap = new Map<string, { revenue: number; orderCount: number }>();

    for (const order of orders) {
      const dateStr = order.createdAt.toISOString().split('T')[0]; // YYYY-MM-DD format
      const existing = revenueMap.get(dateStr) || { revenue: 0, orderCount: 0 };
      revenueMap.set(dateStr, {
        revenue: existing.revenue + toNumber(order.totalAmount),
        orderCount: existing.orderCount + 1,
      });
    }

    // Convert to array and sort by date
    const result: RevenueByDay[] = Array.from(revenueMap.entries())
      .map(([date, data]) => ({
        date,
        revenue: data.revenue,
        orders: data.orderCount,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return result;
  }

  /**
   * Get top 10 products by total quantity sold in date range
   */
  async getTopProducts(startDate: Date, endDate: Date): Promise<TopProduct[]> {
    // Get all order items for orders in date range
    const orderItems = await db.orderItem.findMany({
      where: {
        order: {
          createdAt: {
            gte: startDate,
            lte: endDate,
          },
          status: {
            in: ['paid', 'delivered'],
          },
        },
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            category: {
              select: {
                name: true,
              },
            },
          },
        },
        order: {
          select: {
            totalAmount: true,
          },
        },
      },
    });

    // Group by product and sum quantities
    const productMap = new Map<
      number,
      {
        productId: number;
        productName: string;
        categoryName: string | null;
        totalQuantity: number;
        totalRevenue: number;
      }
    >();

    for (const item of orderItems) {
      const key = item.productId;
      const existing = productMap.get(key);

      if (existing) {
        existing.totalQuantity += item.quantity;
        existing.totalRevenue += toNumber(item.unitPrice) * item.quantity;
      } else {
        productMap.set(key, {
          productId: item.productId,
          productName: item.product.name,
          categoryName: (item.product as any).category?.name ?? null,
          totalQuantity: item.quantity,
          totalRevenue: toNumber(item.unitPrice) * item.quantity,
        });
      }
    }

    // Convert to array, sort by quantity DESC, take top 10
    const result: TopProduct[] = Array.from(productMap.values())
      .sort((a, b) => b.totalQuantity - a.totalQuantity)
      .slice(0, 10);

    return result;
  }

  /**
   * Get summary statistics for date range
   * - Total orders (paid or delivered)
   * - Total revenue (paid or delivered)
   * - New users count (created in date range)
   */
  async getSummary(startDate: Date, endDate: Date): Promise<ReportSummary> {
    // Get total orders and revenue
    const orderStats = await db.order.aggregate({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
        status: {
          in: ['paid', 'delivered'],
        },
      },
      _count: {
        id: true,
      },
      _sum: {
        totalAmount: true,
      },
    });

    // Get new users count
    const newUsersCount = await db.user.count({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    return {
      totalOrders: orderStats._count.id,
      totalRevenue: Number(orderStats._sum.totalAmount || 0),
      newUsers: newUsersCount,
      averageOrderValue: orderStats._count.id > 0
        ? Number(orderStats._sum.totalAmount || 0) / orderStats._count.id
        : 0,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
    };
  }
}

export const reportsService = new ReportsService();
