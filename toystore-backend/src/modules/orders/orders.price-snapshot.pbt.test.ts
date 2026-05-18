import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import fc from 'fast-check';
import { prisma as db } from '../../config/database';
import { ordersService } from './orders.service';
import { cartService } from '../cart/cart.service';

/**
 * Property-Based Test for OrderItem Price Snapshot (P5)
 * **Validates: Requirements 6.3**
 * 
 * Property P5: OrderItem Price Snapshot
 * The unitPrice in OrderItem must be immutable and equal to the product price at order creation time
 * Updating product price after order creation should NOT affect existing OrderItem prices
 * 
 * ∀ orderItem: OrderItem,
 *   orderItem.unitPrice = product.price at time of order creation
 *   (immutable after order creation)
 */

describe('P5 - OrderItem Price Snapshot', () => {
  let userId: number;
  let categoryId: number;
  let productId: number;

  beforeAll(async () => {
    // Create test user
    const user = await db.user.create({
      data: {
        name: 'Price Snapshot Test User',
        email: `snapshot-${Date.now()}@example.com`,
        passwordHash: 'hashed_password',
        phone: '0901234567',
      },
    });
    userId = user.id;

    // Create test category
    const category = await db.category.create({
      data: {
        name: 'Test Category',
        description: 'Test category for price snapshot tests',
      },
    });
    categoryId = category.id;

    // Create test product
    const product = await db.product.create({
      data: {
        categoryId,
        name: 'Test Product',
        description: 'Test product for price snapshot',
        price: 100000,
        stockQuantity: 100,
      },
    });
    productId = product.id;
  });

  afterAll(async () => {
    // Cleanup - need to delete in correct order due to foreign key constraints
    await db.orderItem.deleteMany({});
    await db.order.deleteMany({ where: { userId } });
    await db.payment.deleteMany({});
    await db.cartItem.deleteMany({});
    await db.cart.deleteMany({ where: { userId } });
    // Delete all products in this category first
    await db.product.deleteMany({ where: { categoryId } });
    await db.category.deleteMany({ where: { id: categoryId } });
    await db.user.deleteMany({ where: { id: userId } });
  });

  it('should capture product price at order creation time', async () => {
    // Get original product price
    const originalProduct = await db.product.findUnique({ where: { id: productId } });
    const originalPrice = Number(originalProduct!.price);

    // Add to cart and create order
    await cartService.addItem(userId, productId, 2);
    const order = await ordersService.createOrder(userId, 'Test Address');

    // Verify OrderItem has correct price
    expect(order.items[0].unitPrice).toBe(originalPrice);
  });

  it('should not update OrderItem price when product price changes', async () => {
    // Create order with original price
    const originalProduct = await db.product.findUnique({ where: { id: productId } });
    const originalPrice = Number(originalProduct!.price);

    await cartService.addItem(userId, productId, 1);
    const order = await ordersService.createOrder(userId, 'Test Address');

    const orderItemPriceBeforeUpdate = order.items[0].unitPrice;
    expect(orderItemPriceBeforeUpdate).toBe(originalPrice);

    // Update product price
    const newPrice = 250000;
    await db.product.update({
      where: { id: productId },
      data: { price: newPrice },
    });

    // Verify OrderItem price hasn't changed
    const orderDetail = await ordersService.getOrderDetail(userId, order.id);
    expect(orderDetail?.items[0].unitPrice).toBe(originalPrice);
    expect(orderDetail?.items[0].unitPrice).not.toBe(newPrice);

    // Restore original price
    await db.product.update({
      where: { id: productId },
      data: { price: originalPrice },
    });
  });

  it('should maintain price snapshot for multiple items', async () => {
    // Create multiple products with different prices
    const products = [];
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
      products.push({ id: product.id, price });
    }

    // Add all to cart
    for (const product of products) {
      await cartService.addItem(userId, product.id, 1);
    }

    // Create order
    const order = await ordersService.createOrder(userId, 'Test Address');

    // Verify all items have correct prices
    // Need to match by productId since order.items might not be in same order
    for (const product of products) {
      const orderItem = order.items.find(item => item.productId === product.id);
      expect(orderItem?.unitPrice).toBe(product.price);
    }

    // Update all product prices
    for (const product of products) {
      await db.product.update({
        where: { id: product.id },
        data: { price: product.price * 2 },
      });
    }

    // Verify OrderItem prices haven't changed
    const orderDetail = await ordersService.getOrderDetail(userId, order.id);
    for (const product of products) {
      const orderItem = orderDetail!.items.find(item => item.productId === product.id);
      expect(orderItem?.unitPrice).toBe(product.price);
    }

    // Cleanup
    for (const product of products) {
      await db.product.delete({ where: { id: product.id } });
    }
  });

  it('should preserve price snapshot with property-based testing', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.tuple(
          fc.integer({ min: 10000, max: 500000 }),
          fc.integer({ min: 1, max: 10 }),
          fc.integer({ min: 10000, max: 500000 })
        ),
        async ([originalPrice, quantity, newPrice]: [number, number, number]) => {
          // Create product with original price
          const product = await db.product.create({
            data: {
              categoryId,
              name: `Test Product ${originalPrice}`,
              price: originalPrice,
              stockQuantity: 100,
            },
          });

          // Add to cart and create order
          await cartService.addItem(userId, product.id, quantity);
          const order = await ordersService.createOrder(userId, 'Test Address');

          // Verify price snapshot
          const snapshotPrice = order.items[0].unitPrice;
          expect(snapshotPrice).toBe(originalPrice);

          // Update product price
          await db.product.update({
            where: { id: product.id },
            data: { price: newPrice },
          });

          // Verify snapshot is preserved
          const orderDetail = await ordersService.getOrderDetail(userId, order.id);
          expect(orderDetail?.items[0].unitPrice).toBe(originalPrice);
          expect(orderDetail?.items[0].unitPrice).not.toBe(newPrice);

          // Cleanup
          await db.product.delete({ where: { id: product.id } });

          return true;
        }
      ),
      { numRuns: 10 }
    );
  });

  it('should calculate correct total with price snapshot', async () => {
    // Create order
    const originalProduct = await db.product.findUnique({ where: { id: productId } });
    const originalPrice = Number(originalProduct!.price);
    const quantity = 3;

    await cartService.addItem(userId, productId, quantity);
    const order = await ordersService.createOrder(userId, 'Test Address');

    // Verify total is calculated from snapshot prices
    const expectedTotal = originalPrice * quantity;
    expect(order.totalAmount).toBe(expectedTotal);

    // Update product price
    await db.product.update({
      where: { id: productId },
      data: { price: originalPrice * 2 },
    });

    // Verify order total hasn't changed
    const orderDetail = await ordersService.getOrderDetail(userId, order.id);
    expect(orderDetail?.totalAmount).toBe(expectedTotal);

    // Restore original price
    await db.product.update({
      where: { id: productId },
      data: { price: originalPrice },
    });
  });
});
