import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import fc from 'fast-check';
import { prisma as db } from '../../config/database';
import { paymentService } from './payment.service';
import { ordersService } from '../orders/orders.service';
import { cartService } from '../cart/cart.service';

/**
 * Property-Based Test for Cart Cleared After Payment (P4)
 * **Validates: Requirements 6.4**
 * 
 * Property P4: Cart Cleared After Successful Payment
 * After successful payment, the user's cart must be completely empty
 * 
 * ∀ user: User, ∀ payment: Payment where payment.status = "success",
 *   user.cart.items = []
 */

describe('P4 - Cart Cleared After Successful Payment', () => {
  let userId: number;
  let categoryId: number;
  let productIds: number[] = [];

  beforeAll(async () => {
    // Create test user
    const user = await db.user.create({
      data: {
        name: 'Payment Test User',
        email: `payment-${Date.now()}@example.com`,
        passwordHash: 'hashed_password',
        phone: '0901234567',
      },
    });
    userId = user.id;

    // Create test category
    const category = await db.category.create({
      data: {
        name: 'Test Category',
        description: 'Test category for payment tests',
      },
    });
    categoryId = category.id;

    // Create multiple test products
    const prices = [50000, 100000, 200000];
    for (const price of prices) {
      const product = await db.product.create({
        data: {
          categoryId,
          name: `Product ${price}`,
          price,
          stockQuantity: 100,
        },
      });
      productIds.push(product.id);
    }
  });

  afterAll(async () => {
    // Cleanup
    await db.orderItem.deleteMany({});
    await db.order.deleteMany({ where: { userId } });
    await db.payment.deleteMany({});
    await db.cartItem.deleteMany({});
    await db.cart.deleteMany({ where: { userId } });
    await db.product.deleteMany({ where: { categoryId } });
    await db.category.deleteMany({ where: { id: categoryId } });
    await db.user.deleteMany({ where: { id: userId } });
  });

  it('should clear cart after successful payment', async () => {
    // Add item to cart
    await cartService.addItem(userId, productIds[0], 2);

    // Verify cart has items
    let cart = await cartService.getCart(userId);
    expect(cart?.items.length).toBeGreaterThan(0);

    // Create order
    const order = await ordersService.createOrder(userId, 'Test Address');

    // Process payment
    await paymentService.processPayment(userId, order.id);

    // Verify cart is empty
    cart = await cartService.getCart(userId);
    expect(cart?.items).toHaveLength(0);
    expect(cart?.total).toBe(0);
  });

  it('should clear cart with multiple items after payment', async () => {
    // Add multiple items to cart
    await cartService.addItem(userId, productIds[0], 1);
    await cartService.addItem(userId, productIds[1], 2);
    await cartService.addItem(userId, productIds[2], 3);

    // Verify cart has items
    let cart = await cartService.getCart(userId);
    expect(cart?.items.length).toBe(3);

    // Create order
    const order = await ordersService.createOrder(userId, 'Test Address');

    // Process payment
    await paymentService.processPayment(userId, order.id);

    // Verify cart is empty
    cart = await cartService.getCart(userId);
    expect(cart?.items).toHaveLength(0);
    expect(cart?.total).toBe(0);
  });

  it('should maintain empty cart after payment', async () => {
    // Add item to cart
    await cartService.addItem(userId, productIds[0], 1);

    // Create order and process payment
    const order = await ordersService.createOrder(userId, 'Test Address');
    await paymentService.processPayment(userId, order.id);

    // Verify cart is empty
    let cart = await cartService.getCart(userId);
    expect(cart?.items).toHaveLength(0);

    // Verify cart remains empty on subsequent checks
    cart = await cartService.getCart(userId);
    expect(cart?.items).toHaveLength(0);
  });

  it('should clear cart with property-based testing', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.tuple(
            fc.integer({ min: 0, max: productIds.length - 1 }),
            fc.integer({ min: 1, max: 10 })
          ),
          { minLength: 1, maxLength: 5 }
        ),
        async (items: Array<[number, number]>) => {
          // Clear cart first
          await cartService.clearCart(userId);

          // Add items to cart
          for (const [productIndex, quantity] of items) {
            try {
              await cartService.addItem(userId, productIds[productIndex], quantity);
            } catch {
              // Skip if stock exceeded
              continue;
            }
          }

          // Verify cart has items
          let cart = await cartService.getCart(userId);
          if (!cart || cart.items.length === 0) {
            return true; // Skip if cart is empty
          }

          // Create order
          const order = await ordersService.createOrder(userId, 'Test Address');

          // Process payment
          await paymentService.processPayment(userId, order.id);

          // Verify cart is empty
          cart = await cartService.getCart(userId);
          return cart?.items.length === 0 && cart?.total === 0;
        }
      ),
      { numRuns: 15 }
    );
  });

  it('should verify payment status is success when cart is cleared', async () => {
    // Add item to cart
    await cartService.addItem(userId, productIds[0], 1);

    // Create order
    const order = await ordersService.createOrder(userId, 'Test Address');

    // Process payment
    const paymentResult = await paymentService.processPayment(userId, order.id);

    // Verify payment was successful
    expect(paymentResult.status).toBe('success');

    // Verify cart is empty
    const cart = await cartService.getCart(userId);
    expect(cart?.items).toHaveLength(0);

    // Verify payment record exists with success status
    const payment = await db.payment.findUnique({
      where: { orderId: order.id },
    });
    expect(payment?.status).toBe('success');
  });
});
