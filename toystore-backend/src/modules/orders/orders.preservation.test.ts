/**
 * Preservation Tests — Orders Module
 *
 * These tests confirm existing CORRECT behavior that must be preserved
 * after all bug fixes are applied.
 *
 * EXPECTED: All tests PASS on unfixed code.
 *
 * Validates: Bug 3 — Requirements 3.1, 3.2
 */

import { OrdersService } from './orders.service';

// Mock Prisma
jest.mock('../../config/database', () => ({
  prisma: {
    order: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    orderItem: {
      create: jest.fn(),
    },
    cart: {
      findUnique: jest.fn(),
    },
  },
}));

import { prisma as db } from '../../config/database';

const mockDb = db as jest.Mocked<typeof db>;

describe('Preservation — Orders: GET /orders returns only the requesting user\'s own orders', () => {
  let ordersService: OrdersService;

  beforeEach(() => {
    jest.clearAllMocks();
    ordersService = new OrdersService();
  });

  it('getUserOrders() returns only orders belonging to the specified userId', async () => {
    const userId = 42;

    const userOrders = [
      {
        id: 1,
        userId,
        totalAmount: { toString: () => '100.00' },
        status: 'pending',
        shippingAddress: '123 Main St',
        createdAt: new Date('2024-01-15'),
        updatedAt: new Date('2024-01-15'),
        items: [
          {
            id: 10,
            orderId: 1,
            productId: 5,
            quantity: 2,
            unitPrice: { toString: () => '50.00' },
            product: { id: 5, name: 'Toy Car' },
          },
        ],
      },
    ];

    (mockDb.order.count as jest.Mock).mockResolvedValue(1);
    (mockDb.order.findMany as jest.Mock).mockResolvedValue(userOrders);

    const result = await ordersService.getUserOrders(userId);

    // Verify the query was scoped to the correct userId
    expect(mockDb.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId },
      })
    );

    // Verify all returned orders belong to the user
    expect(result.orders).toHaveLength(1);
    expect(result.orders[0].userId).toBe(userId);
  });

  it('getUserOrders() does NOT return orders from other users', async () => {
    const userId = 42;
    const otherUserId = 99;

    // Simulate DB returning only userId=42 orders (DB enforces the filter)
    const userOrders = [
      {
        id: 1,
        userId,
        totalAmount: { toString: () => '200.00' },
        status: 'paid',
        shippingAddress: '456 Oak Ave',
        createdAt: new Date('2024-01-20'),
        updatedAt: new Date('2024-01-20'),
        items: [],
      },
    ];

    (mockDb.order.count as jest.Mock).mockResolvedValue(1);
    (mockDb.order.findMany as jest.Mock).mockResolvedValue(userOrders);

    const result = await ordersService.getUserOrders(userId);

    // None of the returned orders should belong to otherUserId
    const otherUserOrders = result.orders.filter((o) => o.userId === otherUserId);
    expect(otherUserOrders).toHaveLength(0);
  });

  it('getUserOrders() returns pagination metadata correctly', async () => {
    const userId = 1;

    (mockDb.order.count as jest.Mock).mockResolvedValue(25);
    (mockDb.order.findMany as jest.Mock).mockResolvedValue([]);

    const result = await ordersService.getUserOrders(userId, 2, 10);

    expect(result.pagination.page).toBe(2);
    expect(result.pagination.limit).toBe(10);
    expect(result.pagination.total).toBe(25);
    expect(result.pagination.totalPages).toBe(3);
  });
});

describe('Preservation — Orders: PUT /orders/:id/status updates order status correctly', () => {
  let ordersService: OrdersService;

  beforeEach(() => {
    jest.clearAllMocks();
    ordersService = new OrdersService();
  });

  it('updateOrderStatus() transitions from pending to paid successfully', async () => {
    const orderId = 1;

    const existingOrder = {
      id: orderId,
      userId: 1,
      totalAmount: { toString: () => '150.00' },
      status: 'pending',
      shippingAddress: '789 Pine Rd',
      createdAt: new Date('2024-01-10'),
      updatedAt: new Date('2024-01-10'),
      items: [
        {
          id: 20,
          orderId,
          productId: 3,
          quantity: 1,
          unitPrice: { toString: () => '150.00' },
          product: { id: 3, name: 'Lego Set' },
        },
      ],
    };

    const updatedOrder = {
      ...existingOrder,
      status: 'paid',
      updatedAt: new Date('2024-01-11'),
    };

    (mockDb.order.findUnique as jest.Mock).mockResolvedValue(existingOrder);
    (mockDb.order.update as jest.Mock).mockResolvedValue(updatedOrder);

    const result = await ordersService.updateOrderStatus(orderId, 'paid');

    expect(result).not.toBeNull();
    expect(result!.status).toBe('paid');
    expect(mockDb.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: orderId },
        data: { status: 'paid' },
      })
    );
  });

  it('updateOrderStatus() rejects invalid status transitions', async () => {
    const orderId = 2;

    const existingOrder = {
      id: orderId,
      userId: 1,
      totalAmount: { toString: () => '50.00' },
      status: 'delivered',
      shippingAddress: '321 Elm St',
      createdAt: new Date('2024-01-05'),
      updatedAt: new Date('2024-01-05'),
      items: [],
    };

    (mockDb.order.findUnique as jest.Mock).mockResolvedValue(existingOrder);

    await expect(ordersService.updateOrderStatus(orderId, 'pending')).rejects.toThrow();
  });

  it('updateOrderStatus() returns null when order does not exist', async () => {
    (mockDb.order.findUnique as jest.Mock).mockResolvedValue(null);

    const result = await ordersService.updateOrderStatus(999, 'paid');

    expect(result).toBeNull();
  });
});
