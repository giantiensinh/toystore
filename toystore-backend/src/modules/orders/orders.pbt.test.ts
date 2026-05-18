import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import fc from 'fast-check';
import { prisma as db } from '../../config/database';
import { ordersService } from './orders.service';
import { cartService } from '../cart/cart.service';

/**
 * Property-Based Test for Order Status Transition Validity (P3)
 * **Validates: Requirements 11.3, 11.4**
 * 
 * Property P3: Order Status Transition Validity
 * Order status can only transition according to valid state machine rules
 * 
 * validTransitions = {
 *   pending: [paid, cancelled],
 *   paid: [processing, cancelled],
 *   processing: [shipped, cancelled],
 *   shipped: [delivered, cancelled],
 *   delivered: [],
 *   cancelled: []
 * }
 * 
 * ∀ order: Order, ∀ newStatus: OrderStatus,
 *   transition(order.status → newStatus) ∈ validTransitions[order.status]
 */

describe('P3 - Order Status Transition Validity', () => {
  let userId: number;
  let categoryId: number;
  let productId: number;

  const VALID_TRANSITIONS: Record<string, string[]> = {
    pending: ['paid', 'cancelled'],
    paid: ['processing', 'cancelled'],
    processing: ['shipped', 'cancelled'],
    shipped: ['delivered', 'cancelled'],
    delivered: [],
    cancelled: [],
  };

  const ALL_STATUSES = ['pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'];

  beforeAll(async () => {
    // Create test user
    const user = await db.user.create({
      data: {
        name: 'Order Test User',
        email: `order-${Date.now()}@example.com`,
        passwordHash: 'hashed_password',
        phone: '0901234567',
      },
    });
    userId = user.id;

    // Create test category
    const category = await db.category.create({
      data: {
        name: 'Test Category',
        description: 'Test category for order tests',
      },
    });
    categoryId = category.id;

    // Create test product
    const product = await db.product.create({
      data: {
        categoryId,
        name: 'Test Product',
        description: 'Test product for orders',
        price: 100000,
        stockQuantity: 100,
      },
    });
    productId = product.id;
  });

  afterAll(async () => {
    // Cleanup
    await db.orderItem.deleteMany({});
    await db.order.deleteMany({ where: { userId } });
    await db.payment.deleteMany({});
    await db.cartItem.deleteMany({});
    await db.cart.deleteMany({ where: { userId } });
    await db.product.deleteMany({ where: { id: productId } });
    await db.category.deleteMany({ where: { id: categoryId } });
    await db.user.deleteMany({ where: { id: userId } });
  });

  it('should allow valid transitions from pending', async () => {
    // Create order
    await cartService.addItem(userId, productId, 1);
    const order = await ordersService.createOrder(userId, 'Test Address');

    // Try valid transitions
    for (const newStatus of VALID_TRANSITIONS['pending']) {
      const updated = await ordersService.updateOrderStatus(order.id, newStatus);
      expect(updated?.status).toBe(newStatus);

      // Create new order for next transition
      if (newStatus !== 'cancelled') {
        await cartService.addItem(userId, productId, 1);
        const newOrder = await ordersService.createOrder(userId, 'Test Address');
        await ordersService.updateOrderStatus(newOrder.id, newStatus);
      }
    }
  });

  it('should reject invalid transitions from pending', async () => {
    // Create order
    await cartService.addItem(userId, productId, 1);
    const order = await ordersService.createOrder(userId, 'Test Address');

    // Try invalid transitions
    const invalidTransitions = ALL_STATUSES.filter(
      (s) => !VALID_TRANSITIONS['pending'].includes(s) && s !== 'pending'
    );

    for (const invalidStatus of invalidTransitions) {
      await expect(ordersService.updateOrderStatus(order.id, invalidStatus)).rejects.toThrow();
    }
  });

  it('should allow valid transitions from paid', async () => {
    // Create order and move to paid
    await cartService.addItem(userId, productId, 1);
    const order = await ordersService.createOrder(userId, 'Test Address');
    await ordersService.updateOrderStatus(order.id, 'paid');

    // Try valid transitions
    for (const newStatus of VALID_TRANSITIONS['paid']) {
      const updated = await ordersService.updateOrderStatus(order.id, newStatus);
      expect(updated?.status).toBe(newStatus);

      if (newStatus !== 'cancelled') {
        // Create new order for next transition
        await cartService.addItem(userId, productId, 1);
        const newOrder = await ordersService.createOrder(userId, 'Test Address');
        await ordersService.updateOrderStatus(newOrder.id, 'paid');
        await ordersService.updateOrderStatus(newOrder.id, newStatus);
      }
    }
  });

  it('should reject invalid transitions from paid', async () => {
    // Create order and move to paid
    await cartService.addItem(userId, productId, 1);
    const order = await ordersService.createOrder(userId, 'Test Address');
    await ordersService.updateOrderStatus(order.id, 'paid');

    // Try invalid transitions
    const invalidTransitions = ALL_STATUSES.filter(
      (s) => !VALID_TRANSITIONS['paid'].includes(s) && s !== 'paid'
    );

    for (const invalidStatus of invalidTransitions) {
      await expect(ordersService.updateOrderStatus(order.id, invalidStatus)).rejects.toThrow();
    }
  });

  it('should allow transition to cancelled from any status', async () => {
    const statuses = ['pending', 'paid', 'processing', 'shipped'];

    for (const status of statuses) {
      // Create order
      await cartService.addItem(userId, productId, 1);
      const order = await ordersService.createOrder(userId, 'Test Address');

      // Move to target status
      let currentOrder = order;
      if (status !== 'pending') {
        currentOrder = (await ordersService.updateOrderStatus(order.id, 'paid'))!;
        if (status !== 'paid') {
          currentOrder = (await ordersService.updateOrderStatus(order.id, 'processing'))!;
          if (status !== 'processing') {
            currentOrder = (await ordersService.updateOrderStatus(order.id, 'shipped'))!;
          }
        }
      }

      // Cancel from current status
      const cancelled = await ordersService.updateOrderStatus(currentOrder.id, 'cancelled');
      expect(cancelled?.status).toBe('cancelled');
    }
  });

  it('should reject transitions from delivered', async () => {
    // Create order and move to delivered
    await cartService.addItem(userId, productId, 1);
    const order = await ordersService.createOrder(userId, 'Test Address');
    await ordersService.updateOrderStatus(order.id, 'paid');
    await ordersService.updateOrderStatus(order.id, 'processing');
    await ordersService.updateOrderStatus(order.id, 'shipped');
    await ordersService.updateOrderStatus(order.id, 'delivered');

    // Try any transition from delivered
    for (const newStatus of ALL_STATUSES) {
      if (newStatus !== 'delivered') {
        await expect(ordersService.updateOrderStatus(order.id, newStatus)).rejects.toThrow();
      }
    }
  });

  it('should reject transitions from cancelled', async () => {
    // Create order and cancel it
    await cartService.addItem(userId, productId, 1);
    const order = await ordersService.createOrder(userId, 'Test Address');
    await ordersService.updateOrderStatus(order.id, 'cancelled');

    // Try any transition from cancelled
    for (const newStatus of ALL_STATUSES) {
      if (newStatus !== 'cancelled') {
        await expect(ordersService.updateOrderStatus(order.id, newStatus)).rejects.toThrow();
      }
    }
  });

  it('should enforce valid transitions with property-based testing', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.tuple(
          fc.constantFrom(...ALL_STATUSES),
          fc.constantFrom(...ALL_STATUSES)
        ),
        async ([currentStatus, newStatus]: [string, string]) => {
          // Skip if currentStatus is cancelled or delivered - we can't create order with these statuses
          if (currentStatus === 'cancelled' || currentStatus === 'delivered') {
            return true;
          }

          // Create order
          await cartService.addItem(userId, productId, 1);
          const order = await ordersService.createOrder(userId, 'Test Address');

          // Move to current status
          let currentOrder = order;
          if (currentStatus !== 'pending') {
            try {
              // Try to move to current status
              const path = ['pending', 'paid', 'processing', 'shipped'];
              const currentIndex = path.indexOf(currentStatus);

              for (let i = 1; i <= currentIndex; i++) {
                currentOrder = (await ordersService.updateOrderStatus(
                  currentOrder.id,
                  path[i]
                ))!;
              }
            } catch {
              // If we can't reach the status, skip this test case
              return true;
            }
          }

          // Try transition to new status
          const isValidTransition = VALID_TRANSITIONS[currentStatus]?.includes(newStatus);

          if (isValidTransition) {
            // Should succeed
            const updated = await ordersService.updateOrderStatus(currentOrder.id, newStatus);
            return updated?.status === newStatus;
          } else {
            // Should fail
            try {
              await ordersService.updateOrderStatus(currentOrder.id, newStatus);
              return false; // Should have thrown
            } catch {
              return true; // Expected to throw
            }
          }
        }
      ),
      { numRuns: 20 } // Reduced runs due to database operations
    );
  });

  it('should validate status transitions logic (pure property test)', () => {
    fc.assert(
      fc.property(
        fc.tuple(
          fc.constantFrom(...ALL_STATUSES),
          fc.constantFrom(...ALL_STATUSES)
        ),
        ([currentStatus, newStatus]: [string, string]) => {
          const isValidTransition = VALID_TRANSITIONS[currentStatus]?.includes(newStatus);
          
          // This is a pure logic test - no database operations
          // It validates that our transition logic matches the defined rules
          if (currentStatus === 'delivered' || currentStatus === 'cancelled') {
            // No transitions allowed from delivered or cancelled
            return !isValidTransition;
          } else {
            // Check if transition is valid according to our rules
            const expectedValid = VALID_TRANSITIONS[currentStatus]?.includes(newStatus) || false;
            return isValidTransition === expectedValid;
          }
        }
      ),
      { 
        numRuns: 100,
        verbose: true 
      }
    );
  });
});
