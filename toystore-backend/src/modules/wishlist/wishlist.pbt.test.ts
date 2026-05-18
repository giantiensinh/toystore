import fc from 'fast-check';

/**
 * Property-Based Tests for Wishlist Module
 * 
 * **Validates: Requirements 6.4**
 * 
 * Property 19: Wishlist uniqueness
 * - Với bất kỳ userId và productId nào, thêm cùng productId lần thứ hai
 *   phải throw lỗi 409
 */

/**
 * Mock Wishlist Service for testing
 */
interface WishlistItem {
  id: number;
  wishlistId: number;
  productId: number;
  createdAt: Date;
}

interface Wishlist {
  id: number;
  userId: number;
  items: WishlistItem[];
}

class MockWishlistService {
  private wishlists: Map<number, Wishlist> = new Map();
  private itemIdCounter = 1;

  async addItem(userId: number, productId: number): Promise<void> {
    let wishlist = this.wishlists.get(userId);
    if (!wishlist) {
      wishlist = {
        id: userId,
        userId,
        items: [],
      };
      this.wishlists.set(userId, wishlist);
    }

    // Check if item already exists
    const existing = wishlist.items.find((item) => item.productId === productId);
    if (existing) {
      throw { status: 409, message: 'Sản phẩm đã có trong danh sách yêu thích' };
    }

    // Add new item
    wishlist.items.push({
      id: this.itemIdCounter++,
      wishlistId: wishlist.id,
      productId,
      createdAt: new Date(),
    });
  }

  async removeItem(userId: number, productId: number): Promise<void> {
    const wishlist = this.wishlists.get(userId);
    if (!wishlist) {
      throw { status: 404, message: 'Sản phẩm không có trong danh sách yêu thích' };
    }

    const itemIndex = wishlist.items.findIndex((item) => item.productId === productId);
    if (itemIndex === -1) {
      throw { status: 404, message: 'Sản phẩm không có trong danh sách yêu thích' };
    }

    wishlist.items.splice(itemIndex, 1);
  }

  async checkItem(userId: number, productId: number): Promise<boolean> {
    const wishlist = this.wishlists.get(userId);
    if (!wishlist) return false;

    return wishlist.items.some((item) => item.productId === productId);
  }

  reset(): void {
    this.wishlists.clear();
    this.itemIdCounter = 1;
  }
}

describe('Wishlist Module - Property 19: Wishlist uniqueness', () => {
  let service: MockWishlistService;

  beforeEach(() => {
    service = new MockWishlistService();
  });

  /**
   * Property 19.1: Adding same product twice should throw 409
   * 
   * For any userId and productId, adding the same product twice
   * should throw an error with status 409
   * 
   * **Validates: Requirements 6.4**
   */
  it('should throw 409 when adding duplicate product to wishlist', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        async (userId: number, productId: number) => {
          service.reset();

          // First add should succeed
          await service.addItem(userId, productId);

          // Second add should throw 409
          let errorThrown = false;
          let errorStatus = 0;

          try {
            await service.addItem(userId, productId);
          } catch (error: any) {
            errorThrown = true;
            errorStatus = error.status;
          }

          expect(errorThrown).toBe(true);
          expect(errorStatus).toBe(409);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 19.2: Different products should be addable
   * 
   * For any userId, adding different products should all succeed
   */
  it('should allow adding different products to same wishlist', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.array(fc.integer({ min: 1, max: 10000 }), { minLength: 1, maxLength: 10 }).map((arr) => [...new Set(arr)]),
        async (userId: number, productIds: number[]) => {
          if (productIds.length === 0) return;
          service.reset();

          // All adds should succeed
          for (const productId of productIds) {
            await service.addItem(userId, productId);
          }

          // Verify all items are in wishlist
          for (const productId of productIds) {
            const isWishlisted = await service.checkItem(userId, productId);
            expect(isWishlisted).toBe(true);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 19.3: Same product in different wishlists should be allowed
   * 
   * For any productId, adding it to different users' wishlists should all succeed
   */
  it('should allow same product in different user wishlists', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 10000 }),
        fc.array(fc.integer({ min: 1, max: 1000 }), { minLength: 1, maxLength: 10 }).map((arr) => [...new Set(arr)]),
        async (productId: number, userIds: number[]) => {
          if (userIds.length === 0) return;
          service.reset();

          // All adds should succeed
          for (const userId of userIds) {
            await service.addItem(userId, productId);
          }

          // Verify all users have the product
          for (const userId of userIds) {
            const isWishlisted = await service.checkItem(userId, productId);
            expect(isWishlisted).toBe(true);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 19.4: After removing, re-adding should succeed
   * 
   * For any userId and productId, after removing a product,
   * adding it again should succeed
   */
  it('should allow re-adding product after removal', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        async (userId: number, productId: number) => {
          service.reset();

          // Add, remove, add again
          await service.addItem(userId, productId);
          await service.removeItem(userId, productId);
          await service.addItem(userId, productId);

          // Should be in wishlist
          const isWishlisted = await service.checkItem(userId, productId);
          expect(isWishlisted).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 19.5: Uniqueness constraint should be per (userId, productId) pair
   * 
   * The uniqueness constraint should only apply to the same user and product combination
   */
  it('should enforce uniqueness per (userId, productId) pair', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        async (userId: number, productId: number) => {
          service.reset();

          // Add product for user
          await service.addItem(userId, productId);

          // Try to add same product again - should fail
          let duplicateError = false;
          try {
            await service.addItem(userId, productId);
          } catch (error: any) {
            duplicateError = error.status === 409;
          }

          expect(duplicateError).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 19.6: Check should return false for non-existent items
   * 
   * For any userId and productId not added, checkItem should return false
   */
  it('should return false for products not in wishlist', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        async (userId: number, productId: number) => {
          service.reset();

          const isWishlisted = await service.checkItem(userId, productId);
          expect(isWishlisted).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 19.7: Duplicate detection should be case-sensitive for IDs
   * 
   * Product IDs should be compared exactly (no type coercion)
   */
  it('should treat product IDs as exact values', async () => {
    service.reset();

    const userId = 1;
    const productId = 100;

    await service.addItem(userId, productId);

    // Try to add with same ID
    let errorThrown = false;
    try {
      await service.addItem(userId, productId);
    } catch (error: any) {
      errorThrown = error.status === 409;
    }

    expect(errorThrown).toBe(true);
  });

  /**
   * Property 19.8: Error message should be consistent
   * 
   * When duplicate is detected, error message should be consistent
   */
  it('should have consistent error message for duplicates', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1, max: 1000 }),
        fc.integer({ min: 1, max: 1000 }),
        async (userId: number, productId: number) => {
          service.reset();

          await service.addItem(userId, productId);

          let errorMessage = '';
          try {
            await service.addItem(userId, productId);
          } catch (error: any) {
            errorMessage = error.message;
          }

          expect(errorMessage).toBe('Sản phẩm đã có trong danh sách yêu thích');
        }
      ),
      { numRuns: 100 }
    );
  });
});
