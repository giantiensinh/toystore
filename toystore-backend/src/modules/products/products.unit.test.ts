import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { prisma as db } from '../../config/database';
import { productsService } from './products.service';

/**
 * Unit Tests for Product Service (Task 6.2)
 * **Validates: Requirements 10.2, 10.4, 10.6**
 * 
 * Tests:
 * - listProducts with combined filters
 * - createProduct with negative price → expect HTTP 400
 * - softDeleteProduct → product still exists in DB with isActive = false
 */

describe('Product Service - Unit Tests', () => {
  let categoryId: number;
  let productId1: number;
  let productId2: number;
  let productId3: number;

  beforeAll(async () => {
    // Create test category
    const category = await db.category.create({
      data: {
        name: 'Test Category',
        description: 'Test category for product tests',
      },
    });
    categoryId = category.id;

    // Create test products with different prices
    const product1 = await db.product.create({
      data: {
        categoryId,
        name: 'Expensive Product',
        description: 'High price product',
        price: 500000,
        stockQuantity: 10,
      },
    });
    productId1 = product1.id;

    const product2 = await db.product.create({
      data: {
        categoryId,
        name: 'Cheap Product',
        description: 'Low price product',
        price: 50000,
        stockQuantity: 20,
      },
    });
    productId2 = product2.id;

    const product3 = await db.product.create({
      data: {
        categoryId,
        name: 'Medium Product',
        description: 'Medium price product',
        price: 200000,
        stockQuantity: 15,
      },
    });
    productId3 = product3.id;
  });

  afterAll(async () => {
    // Cleanup
    await db.productImage.deleteMany({});
    await db.product.deleteMany({ where: { categoryId } });
    await db.category.deleteMany({ where: { id: categoryId } });
  });

  describe('listProducts with combined filters', () => {
    it('should filter by category', async () => {
      const result = await productsService.listProducts({
        categoryId,
        limit: 20,
      });

      expect(result.products.length).toBeGreaterThan(0);
      expect(result.products.every((p) => p.categoryId === categoryId)).toBe(true);
    });

    it('should filter by price range', async () => {
      const result = await productsService.listProducts({
        minPrice: 100000,
        maxPrice: 300000,
        limit: 20,
      });

      expect(result.products.every((p) => Number(p.price) >= 100000 && Number(p.price) <= 300000)).toBe(true);
    });

    it('should filter by search term (case-insensitive)', async () => {
      const result = await productsService.listProducts({
        search: 'cheap',
        limit: 20,
      });

      expect(result.products.some((p) => p.name.toLowerCase().includes('cheap'))).toBe(true);
    });

    it('should combine multiple filters', async () => {
      const result = await productsService.listProducts({
        categoryId,
        minPrice: 100000,
        maxPrice: 300000,
        search: 'product',
        limit: 20,
      });

      expect(result.products.every((p) => {
        return (
          p.categoryId === categoryId &&
          Number(p.price) >= 100000 &&
          Number(p.price) <= 300000 &&
          p.name.toLowerCase().includes('product')
        );
      })).toBe(true);
    });

    it('should support pagination', async () => {
      const page1 = await productsService.listProducts({
        categoryId,
        page: 1,
        limit: 2,
      });

      expect(page1.pagination.page).toBe(1);
      expect(page1.pagination.limit).toBe(2);
      expect(page1.pagination.total).toBeGreaterThanOrEqual(3);
      expect(page1.pagination.totalPages).toBeGreaterThanOrEqual(2);
    });

    it('should only return active products', async () => {
      const result = await productsService.listProducts({
        categoryId,
        limit: 20,
      });

      expect(result.products.every((p) => p.isActive === true)).toBe(true);
    });
  });

  describe('createProduct with negative price', () => {
    it('should reject negative price', async () => {
      await expect(
        productsService.createProduct({
          categoryId,
          name: 'Invalid Product',
          price: -100,
          stockQuantity: 10,
        })
      ).rejects.toThrow('Price must be greater than 0');
    });

    it('should reject zero price', async () => {
      await expect(
        productsService.createProduct({
          categoryId,
          name: 'Invalid Product',
          price: 0,
          stockQuantity: 10,
        })
      ).rejects.toThrow('Price must be greater than 0');
    });

    it('should accept positive price', async () => {
      const product = await productsService.createProduct({
        categoryId,
        name: 'Valid Product',
        price: 100,
        stockQuantity: 10,
      });

      expect(product).toBeDefined();
      expect(Number(product.price)).toBe(100);

      // Cleanup
      await db.product.delete({ where: { id: product.id } });
    });
  });

  describe('softDeleteProduct', () => {
    it('should mark product as inactive without deleting', async () => {
      // Create a product to delete
      const product = await db.product.create({
        data: {
          categoryId,
          name: 'Product to Delete',
          price: 100000,
          stockQuantity: 5,
        },
      });

      const productId = product.id;

      // Soft delete
      const deleted = await productsService.softDeleteProduct(productId);

      expect(deleted).toBeDefined();
      expect(deleted?.isActive).toBe(false);

      // Verify product still exists in DB
      const inDB = await db.product.findUnique({
        where: { id: productId },
      });

      expect(inDB).toBeDefined();
      expect(inDB?.isActive).toBe(false);

      // Verify product is not returned by listProducts
      const result = await productsService.listProducts({ limit: 20 });
      expect(result.products.find((p) => p.id === productId)).toBeUndefined();

      // Cleanup
      await db.product.delete({ where: { id: productId } });
    });

    it('should return null for non-existent product', async () => {
      const result = await productsService.softDeleteProduct(99999);
      expect(result).toBeNull();
    });

    it('should return null for already inactive product', async () => {
      // Create and delete a product
      const product = await db.product.create({
        data: {
          categoryId,
          name: 'Already Deleted',
          price: 100000,
          stockQuantity: 5,
        },
      });

      await productsService.softDeleteProduct(product.id);

      // Try to delete again
      const result = await productsService.softDeleteProduct(product.id);
      expect(result).toBeNull();

      // Cleanup
      await db.product.delete({ where: { id: product.id } });
    });
  });
});
