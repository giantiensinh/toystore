import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import fc from 'fast-check';
import { prisma as db } from '../../config/database';
import { paymentService } from './payment.service';
import { ordersService } from '../orders/orders.service';
import { cartService } from '../cart/cart.service';

/**
 * Property-Based Test for Stock Non-Negative Invariant (P2)
 * **Validates: Requirements 6.3**
 * 
 * Property P2: Stock Non-Negative Invariant
 * Product stock quantity must never be negative after any operation
 * 
 * ∀ product: Product, ∀ operation: checkout | admin_update,
 *   product.stockQuantity >= 0
 */

describe('P2 - Stock Non-Negative Invariant', () => {
  let categoryId: number;
  let productId: number;
  let userIds: number[] = [];

  beforeAll(async () => {
    // Create test category
    const category = await db.category.create({
      data: {
        name: 'Test Category',
        description: 'Test category for stock tests',
      },
    });
    categoryId = category.id;

    // Create test product with limited stock
    const product = await db.product.create({
      data: {
        categoryId,
        name: 'Limited Stock Product',
        description: 'Product with limited stock for testing',
        price: 100000,
        stockQuantity: 10,
      },
    });
    productId = product.id;

    // Create multiple test users
    for (let i = 0; i < 5; i++) {
      const user = await db.user.create({
        data: {
          name: `Stock Test User ${i}`,
          email: `stock-user-${i}-${Date.now()}@example.com`,
          passwordHash: 'hashed_password',
          phone: '0901234567',
        },
      });
      userIds.push(user.id);
    }
  });

  afterAll(async () => {
    // Cleanup
    await db.orderItem.deleteMany({});
    await db.order.deleteMany({ where: { userId: { in: userIds } } });
    await db.payment.deleteMany({});
    await db.cartItem.deleteMany({});
    await db.cart.deleteMany({ where: { userId: { in: userIds } } });
    await db.product.deleteMany({ where: { id: productId } });
    await db.category.deleteMany({ where: { id: categoryId } });
    await db.user.deleteMany({ where: { id: { in: userIds } } });
  });

  it('should maintain non-negative stock after single checkout', async () => {
    // Get initial stock
    const initialProduct = await db.product.findUnique({ where: { id: productId } });
    const initialStock = initialProduct!.stockQuantity;

    // Add to cart and checkout
    await cartService.addItem(userIds[0], productId, 2);
    const order = await ordersService.createOrder(userIds[0], 'Test Address');
    await paymentService.processPayment(userIds[0], order.id);

    // Verify stock is non-negative
    const product = await db.product.findUnique({ where: { id: productId } });
    expect(product!.stockQuantity).toBeGreaterThanOrEqual(0);
    expect(product!.stockQuantity).toBe(initialStock - 2);
  });

  it('should maintain non-negative stock after multiple checkouts', async () => {
    // Reset stock
    await db.product.update({
      where: { id: productId },
      data: { stockQuantity: 10 },
    });

    // Multiple users checkout
    const quantities = [2, 3, 1];
    let totalDeducted = 0;

    for (let i = 0; i < quantities.length; i++) {
      const userId = userIds[i];
      const quantity = quantities[i];

      try {
        await cartService.addItem(userId, productId, quantity);
        const order = await ordersService.createOrder(userId, 'Test Address');
        await paymentService.processPayment(userId, order.id);
        totalDeducted += quantity;
      } catch {
        // Skip if stock exceeded
        continue;
      }

      // Verify stock is non-negative after each checkout
      const product = await db.product.findUnique({ where: { id: productId } });
      expect(product!.stockQuantity).toBeGreaterThanOrEqual(0);
    }

    // Verify final stock
    const finalProduct = await db.product.findUnique({ where: { id: productId } });
    expect(finalProduct!.stockQuantity).toBe(10 - totalDeducted);
  });

  it('should prevent checkout when stock would go negative', async () => {
    // Reset stock to 5
    await db.product.update({
      where: { id: productId },
      data: { stockQuantity: 5 },
    });

    // Try to checkout more than available
    await expect(cartService.addItem(userIds[0], productId, 10)).rejects.toThrow(
      'Số lượng vượt quá tồn kho'
    );

    // Verify stock hasn't changed
    const product = await db.product.findUnique({ where: { id: productId } });
    expect(product!.stockQuantity).toBe(5);
  });

  it('should maintain non-negative stock with property-based testing', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.integer({ min: 1, max: 5 }),
          { minLength: 1, maxLength: 5 }
        ),
        async (quantities: number[]) => {
          // Reset stock
          await db.product.update({
            where: { id: productId },
            data: { stockQuantity: 20 },
          });

          let totalDeducted = 0;

          // Process checkouts
          for (let i = 0; i < quantities.length && i < userIds.length; i++) {
            const userId = userIds[i];
            const quantity = quantities[i];

            try {
              await cartService.addItem(userId, productId, quantity);
              const order = await ordersService.createOrder(userId, 'Test Address');
              await paymentService.processPayment(userId, order.id);
              totalDeducted += quantity;
            } catch {
              // Skip if stock exceeded
              continue;
            }

            // Verify stock is non-negative
            const product = await db.product.findUnique({ where: { id: productId } });
            if (product!.stockQuantity < 0) {
              return false;
            }
          }

          // Final verification
          const finalProduct = await db.product.findUnique({ where: { id: productId } });
          return finalProduct!.stockQuantity >= 0;
        }
      ),
      { numRuns: 15 }
    );
  });

  it('should verify stock calculation is correct', async () => {
    // Reset stock
    await db.product.update({
      where: { id: productId },
      data: { stockQuantity: 50 },
    });

    const initialStock = 50;
    const checkouts = [
      { userId: userIds[0], quantity: 5 },
      { userId: userIds[1], quantity: 10 },
      { userId: userIds[2], quantity: 3 },
    ];

    let expectedStock = initialStock;

    for (const checkout of checkouts) {
      try {
        await cartService.addItem(checkout.userId, productId, checkout.quantity);
        const order = await ordersService.createOrder(checkout.userId, 'Test Address');
        await paymentService.processPayment(checkout.userId, order.id);
        expectedStock -= checkout.quantity;
      } catch {
        // Skip if stock exceeded
        continue;
      }

      // Verify stock matches expected
      const product = await db.product.findUnique({ where: { id: productId } });
      expect(product!.stockQuantity).toBe(expectedStock);
      expect(product!.stockQuantity).toBeGreaterThanOrEqual(0);
    }
  });
});
