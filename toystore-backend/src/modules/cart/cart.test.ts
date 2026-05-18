import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { prisma as db } from '../../config/database';
import { cartService } from './cart.service';

describe('Cart Service', () => {
  let userId: number;
  let productId: number;

  beforeAll(async () => {
    // Create test user
    const user = await db.user.create({
      data: {
        name: 'Test User',
        email: `test-${Date.now()}@example.com`,
        passwordHash: 'hashed_password',
        phone: '0901234567',
      },
    });
    userId = user.id;

    // Create test category
    const category = await db.category.create({
      data: {
        name: 'Test Category',
        description: 'Test category for cart tests',
      },
    });

    // Create test product
    const product = await db.product.create({
      data: {
        categoryId: category.id,
        name: 'Test Product',
        description: 'Test product for cart',
        price: 100000,
        stockQuantity: 10,
      },
    });
    productId = product.id;
  });

  afterAll(async () => {
    // Cleanup
    await db.cartItem.deleteMany({ where: { cart: { userId } } });
    await db.cart.deleteMany({ where: { userId } });
    await db.product.deleteMany({ where: { id: productId } });
    await db.category.deleteMany({});
    await db.user.deleteMany({ where: { id: userId } });
  });

  describe('getCart', () => {
    it('should return null for non-existent cart', async () => {
      const cart = await cartService.getCart(userId);
      expect(cart).toBeNull();
    });

    it('should return empty cart after creation', async () => {
      const cart = await cartService.getCart(userId);
      expect(cart).toBeNull();
    });
  });

  describe('addItem', () => {
    it('should add item to cart', async () => {
      const cart = await cartService.addItem(userId, productId, 2);
      expect(cart).toBeDefined();
      expect(cart.items).toHaveLength(1);
      expect(cart.items[0].quantity).toBe(2);
      expect(cart.total).toBe(200000); // 100000 * 2
    });

    it('should increase quantity if item already exists', async () => {
      const cart = await cartService.addItem(userId, productId, 3);
      expect(cart.items).toHaveLength(1);
      expect(cart.items[0].quantity).toBe(5); // 2 + 3
      expect(cart.total).toBe(500000); // 100000 * 5
    });

    it('should throw error if quantity exceeds stock', async () => {
      await expect(cartService.addItem(userId, productId, 100)).rejects.toThrow(
        'Số lượng vượt quá tồn kho'
      );
    });

    it('should throw error for non-existent product', async () => {
      await expect(cartService.addItem(userId, 99999, 1)).rejects.toThrow(
        'Product not found'
      );
    });
  });

  describe('updateItem', () => {
    it('should update item quantity', async () => {
      const cart = await cartService.updateItem(userId, productId, 3);
      expect(cart.items[0].quantity).toBe(3);
      expect(cart.total).toBe(300000); // 100000 * 3
    });

    it('should delete item when quantity is 0', async () => {
      const cart = await cartService.updateItem(userId, productId, 0);
      expect(cart.items).toHaveLength(0);
      expect(cart.total).toBe(0);
    });

    it('should throw error if item not found', async () => {
      await expect(cartService.updateItem(userId, 99999, 1)).rejects.toThrow(
        'Item not found in cart'
      );
    });
  });

  describe('removeItem', () => {
    it('should remove item from cart', async () => {
      // Add item first
      await cartService.addItem(userId, productId, 2);
      const cart = await cartService.removeItem(userId, productId);
      expect(cart.items).toHaveLength(0);
      expect(cart.total).toBe(0);
    });

    it('should throw error if item not found', async () => {
      await expect(cartService.removeItem(userId, 99999)).rejects.toThrow(
        'Item not found in cart'
      );
    });
  });

  describe('clearCart', () => {
    it('should clear all items from cart', async () => {
      // Add multiple items
      await cartService.addItem(userId, productId, 2);
      const cart = await cartService.clearCart(userId);
      expect(cart.items).toHaveLength(0);
      expect(cart.total).toBe(0);
    });
  });

  describe('Cart Total Invariant (P1)', () => {
    it('should maintain cart total = sum of (price * quantity)', async () => {
      // Add item
      const cart = await cartService.addItem(userId, productId, 3);
      
      // Verify total
      const expectedTotal = 100000 * 3;
      expect(cart.total).toBe(expectedTotal);
      
      // Update quantity
      const updatedCart = await cartService.updateItem(userId, productId, 5);
      const newExpectedTotal = 100000 * 5;
      expect(updatedCart.total).toBe(newExpectedTotal);
    });
  });
});
