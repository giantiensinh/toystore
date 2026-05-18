/**
 * Preservation Tests — Payment Module
 *
 * These tests confirm existing CORRECT behavior that must be preserved
 * after all bug fixes are applied.
 *
 * EXPECTED: All tests PASS on unfixed code.
 *
 * Validates: Bug 6 — Requirements 3.1, 3.2
 */

import { PaymentService } from './payment.service';

// Mock Prisma
jest.mock('../../config/database', () => ({
  prisma: {
    order: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    payment: {
      upsert: jest.fn(),
    },
    product: {
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

// Mock the mock payment utility
jest.mock('../../utils/mock-payment', () => ({
  processMockPayment: jest.fn(),
}));

// Mock cart service
jest.mock('../cart/cart.service', () => ({
  cartService: {
    clearCart: jest.fn().mockResolvedValue(undefined),
  },
}));

import { prisma as db } from '../../config/database';
import { processMockPayment } from '../../utils/mock-payment';
import { cartService } from '../cart/cart.service';

const mockDb = db as jest.Mocked<typeof db>;
const mockProcessMockPayment = processMockPayment as jest.Mock;
const mockCartService = cartService as jest.Mocked<typeof cartService>;

describe('Preservation — Payment: successful payment flow', () => {
  let paymentService: PaymentService;

  beforeEach(() => {
    jest.clearAllMocks();
    paymentService = new PaymentService();
  });

  it('processPayment() updates order to paid, decrements stock, and clears cart on success', async () => {
    const userId = 1;
    const orderId = 10;

    const mockOrder = {
      id: orderId,
      userId,
      totalAmount: { toString: () => '300.00' },
      status: 'pending',
      shippingAddress: '123 Main St',
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [
        {
          id: 100,
          orderId,
          productId: 5,
          quantity: 2,
          unitPrice: { toString: () => '100.00' },
          product: {
            id: 5,
            name: 'Toy Car',
            stockQuantity: 10,
          },
        },
        {
          id: 101,
          orderId,
          productId: 6,
          quantity: 1,
          unitPrice: { toString: () => '100.00' },
          product: {
            id: 6,
            name: 'Lego Set',
            stockQuantity: 5,
          },
        },
      ],
    };

    const paymentResult = {
      transactionId: 'txn_abc123',
      status: 'success' as const,
      amount: 300,
    };

    (mockDb.order.findFirst as jest.Mock).mockResolvedValue(mockOrder);
    mockProcessMockPayment.mockResolvedValue(paymentResult);
    (mockDb.payment.upsert as jest.Mock).mockResolvedValue({});
    (mockDb.order.update as jest.Mock).mockResolvedValue({ ...mockOrder, status: 'paid' });
    (mockDb.product.update as jest.Mock).mockResolvedValue({});

    // Mock $transaction to execute the callback with a tx object that mirrors db
    (mockDb.$transaction as jest.Mock).mockImplementation(async (callback: any) => {
      const tx = {
        payment: { upsert: mockDb.payment.upsert },
        order: { update: mockDb.order.update },
        product: { update: mockDb.product.update },
      };
      return callback(tx);
    });

    const result = await paymentService.processPayment(userId, orderId);

    // Payment result returned correctly
    expect(result.status).toBe('success');
    expect(result.transactionId).toBe('txn_abc123');

    // Order status updated to paid
    expect(mockDb.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: orderId },
        data: { status: 'paid' },
      })
    );

    // Stock decremented for each item
    expect(mockDb.product.update).toHaveBeenCalledTimes(2);

    // Cart cleared
    expect(mockCartService.clearCart).toHaveBeenCalledWith(userId);
  });

  it('processPayment() calls payment gateway with correct orderId and amount', async () => {
    const userId = 2;
    const orderId = 20;

    const mockOrder = {
      id: orderId,
      userId,
      totalAmount: { toString: () => '500.00' },
      status: 'pending',
      shippingAddress: '456 Oak Ave',
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [],
    };

    (mockDb.order.findFirst as jest.Mock).mockResolvedValue(mockOrder);
    mockProcessMockPayment.mockResolvedValue({
      transactionId: 'txn_xyz789',
      status: 'success' as const,
      amount: 500,
    });
    (mockDb.payment.upsert as jest.Mock).mockResolvedValue({});
    (mockDb.order.update as jest.Mock).mockResolvedValue({ ...mockOrder, status: 'paid' });

    // Mock $transaction to execute the callback
    (mockDb.$transaction as jest.Mock).mockImplementation(async (callback: any) => {
      const tx = {
        payment: { upsert: mockDb.payment.upsert },
        order: { update: mockDb.order.update },
        product: { update: mockDb.product.update },
      };
      return callback(tx);
    });

    await paymentService.processPayment(userId, orderId);

    expect(mockProcessMockPayment).toHaveBeenCalledWith(orderId, 500);
  });
});

describe('Preservation — Payment: non-pending order is rejected', () => {
  let paymentService: PaymentService;

  beforeEach(() => {
    jest.clearAllMocks();
    paymentService = new PaymentService();
  });

  it('processPayment() throws error when order status is not pending', async () => {
    const userId = 1;
    const orderId = 30;

    const paidOrder = {
      id: orderId,
      userId,
      totalAmount: { toString: () => '100.00' },
      status: 'paid', // already paid
      shippingAddress: '789 Pine Rd',
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [],
    };

    (mockDb.order.findFirst as jest.Mock).mockResolvedValue(paidOrder);

    await expect(paymentService.processPayment(userId, orderId)).rejects.toThrow(
      'Order is not in pending status'
    );

    // Payment gateway should NOT be called
    expect(mockProcessMockPayment).not.toHaveBeenCalled();
  });

  it('processPayment() throws error when order is cancelled', async () => {
    const userId = 1;
    const orderId = 31;

    const cancelledOrder = {
      id: orderId,
      userId,
      totalAmount: { toString: () => '100.00' },
      status: 'cancelled',
      shippingAddress: '789 Pine Rd',
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [],
    };

    (mockDb.order.findFirst as jest.Mock).mockResolvedValue(cancelledOrder);

    await expect(paymentService.processPayment(userId, orderId)).rejects.toThrow(
      'Order is not in pending status'
    );
  });

  it('processPayment() throws error when order is not found', async () => {
    (mockDb.order.findFirst as jest.Mock).mockResolvedValue(null);

    await expect(paymentService.processPayment(1, 999)).rejects.toThrow('Order not found');
  });
});
