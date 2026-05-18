import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import fc from 'fast-check';
import { prisma as db } from '../../config/database';
import { cartService } from './cart.service';

/**
 * Property-Based Test for Cart Total Invariant (P1)
 * **Validates: Requirements 5.5**
 * 
 * Property P1: Cart Total Invariant
 * The total value of a cart must always equal the sum of (price × quantity) for all items
 * 
 * ∀ cart: Cart,
 *   cart.total = Σ (item.product.price × item.quantity)
 *   for all item in cart.items
 */

describe('P1 - Cart Total Invariant', () => {
  let userId: number;
  let categoryId: number;
  let productIds: number[] = [];

  beforeAll(async () => {
    // Create test user
    const user = await db.user.create({
      data: {
        name: 'Cart Test User',
        email: `cart-${Date.now()}@example.com`,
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
    categoryId = category.id;

    // Create multiple test products with different prices
    const prices = [10000, 25000, 50000, 100000, 250000];
    for (const price of prices) {
      const product = await db.product.create({
        data: {
          categoryId,
          name: `Product ${price}`,
          description: `Product with price ${price}`,
          price,
          stockQuantity: 100,
        },
      });
      productIds.push(product.id);
    }
  });

  afterAll(async () => {
    // Cleanup
    await db.cartItem.deleteMany({ where: { cart: { userId } } });
    await db.cart.deleteMany({ where: { userId } });
    await db.product.deleteMany({ where: { categoryId } });
    await db.category.deleteMany({ where: { id: categoryId } });
    await db.user.deleteMany({ where: { id: userId } });
  });

  it('should maintain cart total invariant for single item', async () => {
    const productId = productIds[0];
    const quantity = 5;

    const cart = await cartService.addItem(userId, productId, quantity);

    // Get product price
    const product = await db.product.findUnique({ where: { id: productId } });
    const expectedTotal = Number(product!.price) * quantity;

    expect(cart.total).toBe(expectedTotal);
  });

  it('should maintain cart total invariant for multiple items', async () => {
    // Clear cart first
    await cartService.clearCart(userId);

    // Add multiple items
    const items = [
      { productId: productIds[0], quantity: 2 },
      { productId: productIds[1], quantity: 3 },
      { productId: productIds[2], quantity: 1 },
    ];

    // Clear cart and add all items fresh
    await cartService.clearCart(userId);
    
    for (const item of items) {
      await cartService.addItem(userId, item.productId, item.quantity);
    }

    // Get final cart
    const cart = await cartService.getCart(userId);

    // Calculate expected total
    let expectedTotal = 0;
    for (const item of items) {
      const product = await db.product.findUnique({ where: { id: item.productId } });
      expectedTotal += Number(product!.price) * item.quantity;
    }

    expect(cart?.total).toBe(expectedTotal);
  });

  it('should maintain invariant after updating item quantity', async () => {
    // Clear cart
    await cartService.clearCart(userId);

    // Add item
    let cart = await cartService.addItem(userId, productIds[0], 2);
    const product = await db.product.findUnique({ where: { id: productIds[0] } });
    const price = Number(product!.price);

    // Update quantity
    const newQuantity = 5;
    cart = await cartService.updateItem(userId, productIds[0], newQuantity);

    const expectedTotal = price * newQuantity;
    expect(cart.total).toBe(expectedTotal);
  });

  it('should maintain invariant after removing item', async () => {
    // Clear cart
    await cartService.clearCart(userId);

    // Add multiple items
    await cartService.addItem(userId, productIds[0], 2);
    let cart = await cartService.addItem(userId, productIds[1], 3);

    // Calculate expected total with both items
    const product0 = await db.product.findUnique({ where: { id: productIds[0] } });
    const product1 = await db.product.findUnique({ where: { id: productIds[1] } });
    const expectedTotalBefore = Number(product0!.price) * 2 + Number(product1!.price) * 3;

    expect(cart.total).toBe(expectedTotalBefore);

    // Remove first item
    cart = await cartService.removeItem(userId, productIds[0]);

    // Expected total should only have second item
    const expectedTotalAfter = Number(product1!.price) * 3;
    expect(cart.total).toBe(expectedTotalAfter);
  });

  it('should maintain invariant with property-based testing', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.tuple(
            fc.integer({ min: 0, max: productIds.length - 1 }),
            fc.integer({ min: 1, max: 10 }) // Limit quantity to avoid stock issues
          ),
          { minLength: 1, maxLength: 5 }
        ),
        async (items: Array<[number, number]>) => {
          // Clear cart
          await cartService.clearCart(userId);

          // Add items to cart
          let cart = await cartService.addItem(userId, productIds[items[0][0]], items[0][1]);

          for (let i = 1; i < items.length; i++) {
            const [productIndex, quantity] = items[i];
            try {
              cart = await cartService.addItem(userId, productIds[productIndex], quantity);
            } catch {
              // Skip if stock exceeded
              continue;
            }
          }

          // Calculate expected total
          let expectedTotal = 0;
          for (const item of cart.items) {
            expectedTotal += item.product.price * item.quantity;
          }

          // Verify invariant
          return cart.total === expectedTotal;
        }
      ),
      { numRuns: 20 }
    );
  });

  it('should maintain invariant after clearing cart', async () => {
    // Add items
    await cartService.addItem(userId, productIds[0], 2);
    await cartService.addItem(userId, productIds[1], 3);

    // Clear cart
    const cart = await cartService.clearCart(userId);

    expect(cart.total).toBe(0);
    expect(cart.items).toHaveLength(0);
  });

  /**
   * Property P1: Cart Total Invariant
   * Sinh ngẫu nhiên danh sách CartItem với price và quantity bất kỳ
   * Kiểm tra `cart.total === Σ(item.price × item.quantity)` luôn đúng
   * **Validates: Requirements 5.5**
   */
  it('P1 - Cart Total Invariant Property Test', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            price: fc.integer({ min: 1000, max: 100000 }), // Price from 1,000 to 100,000
            quantity: fc.integer({ min: 1, max: 10 }) // Quantity from 1 to 10
          }),
          { minLength: 1, maxLength: 5 }
        ),
        async (items) => {
          // Clear cart first
          try {
            await cartService.clearCart(userId);
          } catch (error: any) {
            // Cart might not exist yet, which is fine
            if (error.message !== 'Cart not found') {
              throw error;
            }
          }

          const createdProductIds: number[] = [];
          let expectedTotal = 0;

          try {
            // Create products and add to cart
            for (const item of items) {
              // Create a test product
              const product = await db.product.create({
                data: {
                  categoryId,
                  name: `PBT Product ${item.price}`,
                  description: `Property test product`,
                  price: item.price,
                  stockQuantity: item.quantity * 2, // Ensure enough stock
                },
              });

              createdProductIds.push(product.id);

              // Add to cart
              await cartService.addItem(userId, product.id, item.quantity);
              expectedTotal += item.price * item.quantity;
            }

            // Get cart and verify total
            const cart = await cartService.getCart(userId);
            if (!cart) {
              return false; // Cart should exist after adding items
            }

            return cart.total === expectedTotal;
          } finally {
            // Cleanup: remove cart items first, then products
            try {
              await cartService.clearCart(userId);
            } catch (error: any) {
              // Ignore if cart doesn't exist
            }

            // Delete created products
            for (const productId of createdProductIds) {
              try {
                // First delete any cart items referencing this product
                await db.cartItem.deleteMany({
                  where: { productId },
                });
                
                // Then delete the product
                await db.product.delete({
                  where: { id: productId },
                });
              } catch (error: any) {
                // Ignore deletion errors
              }
            }
          }
        }
      ),
      { 
        numRuns: 10,
        verbose: true 
      }
    );
  });
});
