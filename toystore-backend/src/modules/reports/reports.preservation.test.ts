/**
 * Preservation Tests — Reports Module
 *
 * These tests confirm existing CORRECT behavior that must be preserved
 * after all bug fixes are applied.
 *
 * EXPECTED: All tests PASS on unfixed code.
 *
 * Validates: Bug 5 — Requirements 3.1, 3.2
 */

import { ReportsService } from './reports.service';

// Mock Prisma
jest.mock('../../config/database', () => ({
  prisma: {
    order: {
      findMany: jest.fn(),
      aggregate: jest.fn(),
    },
    orderItem: {
      findMany: jest.fn(),
    },
    user: {
      count: jest.fn(),
    },
  },
}));

import { prisma as db } from '../../config/database';

const mockDb = db as jest.Mocked<typeof db>;

describe('Preservation — Reports: getRevenue() returns correct revenue grouped by day', () => {
  let reportsService: ReportsService;

  beforeEach(() => {
    jest.clearAllMocks();
    reportsService = new ReportsService();
  });

  it('getRevenue() groups orders by date and sums revenue correctly', async () => {
    const startDate = new Date('2024-01-01T00:00:00.000Z');
    const endDate = new Date('2024-01-31T23:59:59.999Z');

    const mockOrders = [
      {
        id: 1,
        totalAmount: { toString: () => '100.00' },
        createdAt: new Date('2024-01-15T10:00:00.000Z'),
      },
      {
        id: 2,
        totalAmount: { toString: () => '200.00' },
        createdAt: new Date('2024-01-15T14:00:00.000Z'),
      },
      {
        id: 3,
        totalAmount: { toString: () => '150.00' },
        createdAt: new Date('2024-01-20T09:00:00.000Z'),
      },
    ];

    (mockDb.order.findMany as jest.Mock).mockResolvedValue(mockOrders);

    const result = await reportsService.getRevenue(startDate, endDate);

    // Should have 2 distinct dates
    expect(result).toHaveLength(2);

    // Find the Jan 15 entry
    const jan15 = result.find((r) => r.date === '2024-01-15');
    expect(jan15).toBeDefined();
    expect(jan15!.revenue).toBe(300); // 100 + 200
    expect(jan15!.orders).toBe(2);

    // Find the Jan 20 entry
    const jan20 = result.find((r) => r.date === '2024-01-20');
    expect(jan20).toBeDefined();
    expect(jan20!.revenue).toBe(150);
    expect(jan20!.orders).toBe(1);
  });

  it('getRevenue() returns results sorted by date ascending', async () => {
    const startDate = new Date('2024-01-01T00:00:00.000Z');
    const endDate = new Date('2024-01-31T23:59:59.999Z');

    const mockOrders = [
      {
        id: 3,
        totalAmount: { toString: () => '50.00' },
        createdAt: new Date('2024-01-25T10:00:00.000Z'),
      },
      {
        id: 1,
        totalAmount: { toString: () => '100.00' },
        createdAt: new Date('2024-01-05T10:00:00.000Z'),
      },
      {
        id: 2,
        totalAmount: { toString: () => '75.00' },
        createdAt: new Date('2024-01-15T10:00:00.000Z'),
      },
    ];

    (mockDb.order.findMany as jest.Mock).mockResolvedValue(mockOrders);

    const result = await reportsService.getRevenue(startDate, endDate);

    expect(result).toHaveLength(3);
    expect(result[0].date).toBe('2024-01-05');
    expect(result[1].date).toBe('2024-01-15');
    expect(result[2].date).toBe('2024-01-25');
  });

  it('getRevenue() returns empty array when no orders in range', async () => {
    (mockDb.order.findMany as jest.Mock).mockResolvedValue([]);

    const result = await reportsService.getRevenue(
      new Date('2024-01-01'),
      new Date('2024-01-31')
    );

    expect(result).toEqual([]);
  });

  it('getRevenue() queries only paid or delivered orders', async () => {
    const startDate = new Date('2024-01-01T00:00:00.000Z');
    const endDate = new Date('2024-01-31T23:59:59.999Z');

    (mockDb.order.findMany as jest.Mock).mockResolvedValue([]);

    await reportsService.getRevenue(startDate, endDate);

    expect(mockDb.order.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: { in: ['paid', 'delivered'] },
        }),
      })
    );
  });
});

describe('Preservation — Reports: getSummary() returns correct totals', () => {
  let reportsService: ReportsService;

  beforeEach(() => {
    jest.clearAllMocks();
    reportsService = new ReportsService();
  });

  it('getSummary() returns correct totalOrders, totalRevenue, newUsers, and averageOrderValue', async () => {
    const startDate = new Date('2024-01-01T00:00:00.000Z');
    const endDate = new Date('2024-01-31T23:59:59.999Z');

    (mockDb.order.aggregate as jest.Mock).mockResolvedValue({
      _count: { id: 4 },
      _sum: { totalAmount: { toString: () => '800.00' } },
    });

    (mockDb.user.count as jest.Mock).mockResolvedValue(10);

    const result = await reportsService.getSummary(startDate, endDate);

    expect(result.totalOrders).toBe(4);
    expect(result.totalRevenue).toBe(800);
    expect(result.newUsers).toBe(10);
    expect(result.averageOrderValue).toBe(200); // 800 / 4
  });

  it('getSummary() returns averageOrderValue of 0 when no orders', async () => {
    const startDate = new Date('2024-02-01T00:00:00.000Z');
    const endDate = new Date('2024-02-28T23:59:59.999Z');

    (mockDb.order.aggregate as jest.Mock).mockResolvedValue({
      _count: { id: 0 },
      _sum: { totalAmount: null },
    });

    (mockDb.user.count as jest.Mock).mockResolvedValue(0);

    const result = await reportsService.getSummary(startDate, endDate);

    expect(result.totalOrders).toBe(0);
    expect(result.totalRevenue).toBe(0);
    expect(result.averageOrderValue).toBe(0);
  });

  it('getSummary() includes startDate and endDate in response', async () => {
    const startDate = new Date('2024-03-01T00:00:00.000Z');
    const endDate = new Date('2024-03-31T23:59:59.999Z');

    (mockDb.order.aggregate as jest.Mock).mockResolvedValue({
      _count: { id: 0 },
      _sum: { totalAmount: null },
    });

    (mockDb.user.count as jest.Mock).mockResolvedValue(0);

    const result = await reportsService.getSummary(startDate, endDate);

    expect(result.startDate).toBe('2024-03-01');
    expect(result.endDate).toBe('2024-03-31');
  });
});
