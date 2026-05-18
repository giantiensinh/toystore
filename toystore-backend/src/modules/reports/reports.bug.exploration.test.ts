/**
 * Bug 5 & Bug 9 Exploration Tests — Reports Service
 *
 * Bug 5: getTopProducts() returns TopProduct objects without a `categoryName` field.
 *   The Prisma query does not include category in the product select, so categoryName
 *   is never populated in the response.
 *   EXPECTED: This test FAILS on unfixed code (confirms bug exists).
 *
 * Bug 9: Date normalization uses setHours() (local time) instead of UTC.
 *   When endDate='2024-01-31' is parsed and setHours(23,59,59,999) is called,
 *   the resulting ISO string is NOT '2024-01-31T23:59:59.999Z' in non-UTC timezones.
 *   EXPECTED: This test FAILS on unfixed code in non-UTC environments.
 *   NOTE: In UTC environments this test may pass — the bug is timezone-dependent.
 *
 * Validates: Bug 5 — Requirements 1.1; Bug 9 — Requirements 1.1, 1.2
 */

import { reportsService, TopProduct } from './reports.service';

// Mock the Prisma database client
jest.mock('../../config/database', () => ({
  prisma: {
    orderItem: {
      findMany: jest.fn(),
    },
    order: {
      findMany: jest.fn(),
      aggregate: jest.fn(),
    },
    user: {
      count: jest.fn(),
    },
  },
}));

import { prisma as db } from '../../config/database';

const mockDb = db as jest.Mocked<typeof db>;

describe('Bug 5 — Missing categoryName in Top Products Report', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('getTopProducts() should return objects with a categoryName field', async () => {
    // Simulate a product that HAS a category in the DB
    (mockDb.orderItem.findMany as jest.Mock).mockResolvedValue([
      {
        productId: 1,
        quantity: 5,
        unitPrice: '100.00',
        product: {
          id: 1,
          name: 'Test Toy',
          // category is NOT included in the current query — this is the bug
          // category: { name: 'Toys' },
        },
        order: {
          totalAmount: '500.00',
        },
      },
    ]);

    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');

    const results: TopProduct[] = await reportsService.getTopProducts(startDate, endDate);

    expect(results).toHaveLength(1);

    // BUG 5: This assertion FAILS because categoryName is not in the TopProduct interface
    // and the Prisma query does not include category data
    // Cast to any to bypass TypeScript type check (the field doesn't exist in the type yet)
    expect(results[0] as any).toHaveProperty('categoryName');
  });

  it('getTopProducts() categoryName should be a string or null, not undefined', async () => {
    (mockDb.orderItem.findMany as jest.Mock).mockResolvedValue([
      {
        productId: 2,
        quantity: 3,
        unitPrice: '50.00',
        product: {
          id: 2,
          name: 'Another Toy',
        },
        order: {
          totalAmount: '150.00',
        },
      },
    ]);

    const results = await reportsService.getTopProducts(
      new Date('2024-01-01'),
      new Date('2024-01-31')
    );

    expect(results).toHaveLength(1);

    // BUG 5: categoryName should be string | null, not undefined
    // Cast to any to bypass TypeScript type check (the field doesn't exist in the type yet)
    expect((results[0] as any).categoryName).not.toBeUndefined();
  });
});

describe('Bug 9 — UTC Date Normalization in Reports', () => {
  it('endDate "2024-01-31" should normalize to "2024-01-31T23:59:59.999Z"', () => {
    // Replicate the current (buggy) date normalization logic from reports.controller.ts
    const endDateStr = '2024-01-31';
    const end = new Date(endDateStr);

    // Current buggy approach: setHours uses LOCAL timezone
    end.setHours(23, 59, 59, 999);

    // BUG 9: In non-UTC timezones, this will NOT equal '2024-01-31T23:59:59.999Z'
    // For example, in UTC+7, setHours(23,59,59,999) produces '2024-01-31T16:59:59.999Z'
    expect(end.toISOString()).toBe('2024-01-31T23:59:59.999Z');
  });

  it('correct UTC normalization should produce 2024-01-31T23:59:59.999Z', () => {
    // This is the CORRECT approach (what the fix should do)
    const endDateStr = '2024-01-31';
    const datePart = endDateStr.split('T')[0];
    const correctEnd = new Date(`${datePart}T23:59:59.999Z`);

    // This should always pass regardless of server timezone
    expect(correctEnd.toISOString()).toBe('2024-01-31T23:59:59.999Z');
  });
});
