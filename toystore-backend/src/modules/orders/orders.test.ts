import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { prisma as db } from '../../config/database';
import { ordersService } from './orders.service';
import { cartService } from '../cart/cart.service';

describe('Orders Service', () => {
  let userId: number;
  let productId: number;
  let categoryId: number;

  beforeAll(async () => {
    // Create test user
    const user = await db.user.create({
      data: {
        name: 'Test User',
        email: `test-order-${Date.now()}@example.com`,
        passwordHash: 'hashed_password',
        phone: '0901234567',
      },
    });
    userId = user.id;

    // Create test category
    const category = await db.category.create({
      data: {
        name: 'Test Category',
        description: 'Test category for orders',
      },
    });
    categoryId = category.id;

    // Create test product
    const product = await db.product.create({
      data: {
        categoryId: category.id,
        name: 'Test Product',
        description: 'Test product for orders',
        price: 100000,
        stockQuantity: 50,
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

  describe('createOrder', () => {
    it('should create order from cart with items', async () => {
      // Add items to cart
      await cartService.addItem(userId, productId, 2);

      // Create order
      const order = await ordersService.createOrder(userId, '123 Main St, City');

      expect(order).toBeDefined();
      expect(order.status).toBe('pending');
      expect(order.shippingAddress).toBe('123 Main St, City');
      expect(order.items).toHaveLength(1);
      expect(order.items[0].quantity).toBe(2);
      expect(order.items[0].unitPrice).toBe(100000);
      expect(order.totalAmount).toBe(200000); // 100000 * 2
    });

    it('should throw error if cart is empty', async () => {
      // Create new user with empty cart
      const newUser = await db.user.create({
        data: {
          name: 'Empty Cart User',
          email: `empty-${Date.now()}@example.com`,
          passwordHash: 'hashed_password',
        },
      });

      await expect(ordersService.createOrder(newUser.id, '123 Main St')).rejects.toThrow(
        'Cart is empty'
      );

      // Cleanup
      await db.user.deleteMany({ where: { id: newUser.id } });
    });

    it('should throw error if stock is insufficient', async () => {
      // Create new user
      const newUser = await db.user.create({
        data: {
          name: 'Low Stock User',
          email: `lowstock-${Date.now()}@example.com`,
          passwordHash: 'hashed_password',
        },
      });

      // Add more items than available stock
      await cartService.addItem(newUser.id, productId, 100);

      await expect(ordersService.createOrder(newUser.id, '123 Main St')).rejects.toThrow(
        'Insufficient stock'
      );

      // Cleanup
      await db.cartItem.deleteMany({});
      await db.cart.deleteMany({ where: { userId: newUser.id } });
      await db.user.deleteMany({ where: { id: newUser.id } });
    });

    it('should capture price snapshot in OrderItem', async () => {
      // Create new user and add to cart
      const newUser = await db.user.create({
        data: {
          name: 'Snapshot User',
          email: `snapshot-${Date.now()}@example.com`,
          passwordHash: 'hashed_password',
        },
      });

      await cartService.addItem(newUser.id, productId, 1);

      // Get original price
      const originalPrice = 100000;

      // Create order
      const order = await ordersService.createOrder(newUser.id, '123 Main St');

      // Verify unitPrice matches original price
      expect(order.items[0].unitPrice).toBe(originalPrice);

      // Update product price
      await db.product.update({
        where: { id: productId },
        data: { price: 150000 },
      });

      // Verify OrderItem price didn't change
      const orderDetail = await ordersService.getOrderDetail(newUser.id, order.id);
      expect(orderDetail?.items[0].unitPrice).toBe(originalPrice);

      // Cleanup
      await db.orderItem.deleteMany({});
      await db.order.deleteMany({ where: { userId: newUser.id } });
      await db.cartItem.deleteMany({});
      await db.cart.deleteMany({ where: { userId: newUser.id } });
      await db.user.deleteMany({ where: { id: newUser.id } });

      // Restore product price
      await db.product.update({
        where: { id: productId },
        data: { price: 100000 },
      });
    });
  });

  describe('getUserOrders', () => {
    it('should return user orders sorted by createdAt DESC', async () => {
      // Create multiple orders
      await cartService.addItem(userId, productId, 1);
      const order1 = await ordersService.createOrder(userId, 'Address 1');

      // Wait a bit to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 100));

      await cartService.addItem(userId, productId, 1);
      const order2 = await ordersService.createOrder(userId, 'Address 2');

      // Get user orders
      const result = await ordersService.getUserOrders(userId);

      expect(result.orders).toHaveLength(2);
      expect(result.orders[0].id).toBe(order2.id); // Most recent first
      expect(result.orders[1].id).toBe(order1.id);
    });

    it('should support pagination', async () => {
      const result = await ordersService.getUserOrders(userId, 1, 1);
      expect(result.pagination.page).toBe(1);
      expect(result.pagination.limit).toBe(1);
      expect(result.pagination.total).toBeGreaterThanOrEqual(1);
    });
  });

  describe('getOrderDetail', () => {
    it('should return order detail with items', async () => {
      // Create order
      await cartService.addItem(userId, productId, 2);
      const createdOrder = await ordersService.createOrder(userId, 'Test Address');

      // Get order detail
      const order = await ordersService.getOrderDetail(userId, createdOrder.id);

      expect(order).toBeDefined();
      expect(order?.id).toBe(createdOrder.id);
      expect(order?.items).toHaveLength(1);
      expect(order?.items[0].quantity).toBe(2);
    });

    it('should return null if order not found', async () => {
      const order = await ordersService.getOrderDetail(userId, 99999);
      expect(order).toBeNull();
    });

    it('should return null if user does not own order', async () => {
      // Create another user
      const otherUser = await db.user.create({
        data: {
          name: 'Other User',
          email: `other-${Date.now()}@example.com`,
          passwordHash: 'hashed_password',
        },
      });

      // Create order for first user
      await cartService.addItem(userId, productId, 1);
      const order = await ordersService.createOrder(userId, 'Address');

      // Try to get order as other user
      const result = await ordersService.getOrderDetail(otherUser.id, order.id);
      expect(result).toBeNull();

      // Cleanup
      await db.user.deleteMany({ where: { id: otherUser.id } });
    });
  });

  describe('adminListOrders', () => {
    it('should list all orders', async () => {
      const result = await ordersService.adminListOrders({});
      expect(result.orders).toBeDefined();
      expect(result.pagination).toBeDefined();
    });

    it('should filter by status', async () => {
      const result = await ordersService.adminListOrders({ status: 'pending' });
      expect(result.orders.every((o) => o.status === 'pending')).toBe(true);
    });

    it('should filter by date range', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 1);
      const endDate = new Date();

      const result = await ordersService.adminListOrders({ startDate, endDate });
      expect(result.orders).toBeDefined();
    });
  });

  describe('updateOrderStatus', () => {
    it('should update order status with valid transition', async () => {
      // Create order
      await cartService.addItem(userId, productId, 1);
      const order = await ordersService.createOrder(userId, 'Address');

      // Update status: pending -> paid
      const updated = await ordersService.updateOrderStatus(order.id, 'paid');
      expect(updated?.status).toBe('paid');
    });

    it('should throw error for invalid transition', async () => {
      // Create order
      await cartService.addItem(userId, productId, 1);
      const order = await ordersService.createOrder(userId, 'Address');

      // Try invalid transition: pending -> shipped
      await expect(ordersService.updateOrderStatus(order.id, 'shipped')).rejects.toThrow(
        'Invalid status transition'
      );
    });

    it('should allow transition to cancelled from any status', async () => {
      // Create order
      await cartService.addItem(userId, productId, 1);
      const order = await ordersService.createOrder(userId, 'Address');

      // Update to paid
      await ordersService.updateOrderStatus(order.id, 'paid');

      // Cancel from paid status
      const cancelled = await ordersService.updateOrderStatus(order.id, 'cancelled');
      expect(cancelled?.status).toBe('cancelled');
    });

    it('should return null if order not found', async () => {
      const result = await ordersService.updateOrderStatus(99999, 'paid');
      expect(result).toBeNull();
    });
  });

  describe('Order Status Transition Validity (P3)', () => {
    it('should enforce valid status transitions', async () => {
      // Create order
      await cartService.addItem(userId, productId, 1);
      const order = await ordersService.createOrder(userId, 'Address');

      // Valid path: pending -> paid -> processing -> shipped -> delivered
      let current = order;
      const validPath = ['paid', 'processing', 'shipped', 'delivered'];

      for (const status of validPath) {
        current = (await ordersService.updateOrderStatus(current.id, status))!;
        expect(current.status).toBe(status);
      }
    });

    it('should reject invalid transitions', async () => {
      // Create order
      await cartService.addItem(userId, productId, 1);
      const order = await ordersService.createOrder(userId, 'Address');

      // Invalid transitions from pending
      const invalidTransitions = ['processing', 'shipped', 'delivered'];

      for (const status of invalidTransitions) {
        await expect(ordersService.updateOrderStatus(order.id, status)).rejects.toThrow();
      }
    });
  });
});
