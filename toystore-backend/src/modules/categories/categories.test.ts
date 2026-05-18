import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { categoriesService } from './categories.service';
import { prisma } from '../../config/database';

describe('Categories Service', () => {
  // Clean up test data after each test
  afterEach(async () => {
    await prisma.category.deleteMany({
      where: {
        name: {
          contains: 'Test',
        },
      },
    });
  });

  describe('getAllCategories', () => {
    it('should return all categories with product count', async () => {
      // Create test category
      const testCategory = await prisma.category.create({
        data: {
          name: 'Test Category',
          description: 'Test description',
        },
      });

      const categories = await categoriesService.getAllCategories();

      expect(categories).toBeInstanceOf(Array);
      expect(categories.length).toBeGreaterThan(0);
      
      const foundCategory = categories.find(cat => cat.id === testCategory.id);
      expect(foundCategory).toBeDefined();
      expect(foundCategory?.name).toBe('Test Category');
      expect(foundCategory?._count.products).toBeDefined();
    });
  });

  describe('createCategory', () => {
    it('should create a new category successfully', async () => {
      const categoryData = {
        name: 'Test New Category',
        description: 'Test description',
        imageUrl: 'https://example.com/image.jpg',
      };

      const result = await categoriesService.createCategory(categoryData);

      expect(result.name).toBe(categoryData.name);
      expect(result.description).toBe(categoryData.description);
      expect(result.imageUrl).toBe(categoryData.imageUrl);
      expect(result.id).toBeDefined();
      expect(result.createdAt).toBeDefined();
    });

    it('should throw error when category name already exists', async () => {
      const categoryData = {
        name: 'Test Duplicate Category',
        description: 'Test description',
      };

      // Create first category
      await categoriesService.createCategory(categoryData);

      // Try to create duplicate
      await expect(categoriesService.createCategory(categoryData))
        .rejects
        .toMatchObject({
          statusCode: 409,
          message: 'Tên danh mục đã tồn tại',
        });
    });
  });

  describe('updateCategory', () => {
    it('should update category successfully', async () => {
      // Create test category
      const testCategory = await prisma.category.create({
        data: {
          name: 'Test Update Category',
          description: 'Original description',
        },
      });

      const updateData = {
        name: 'Updated Test Category',
        description: 'Updated description',
      };

      const result = await categoriesService.updateCategory(testCategory.id, updateData);

      expect(result.name).toBe(updateData.name);
      expect(result.description).toBe(updateData.description);
      expect(result.id).toBe(testCategory.id);
    });

    it('should throw error when updating to existing category name', async () => {
      // Create two test categories
      const category1 = await prisma.category.create({
        data: { name: 'Test Category 1' },
      });

      const category2 = await prisma.category.create({
        data: { name: 'Test Category 2' },
      });

      // Try to update category2 to have same name as category1
      await expect(categoriesService.updateCategory(category2.id, { name: 'Test Category 1' }))
        .rejects
        .toMatchObject({
          statusCode: 409,
          message: 'Tên danh mục đã tồn tại',
        });
    });

    it('should throw error when category does not exist', async () => {
      await expect(categoriesService.updateCategory(99999, { name: 'Non-existent' }))
        .rejects
        .toMatchObject({
          statusCode: 404,
          message: 'Danh mục không tồn tại',
        });
    });
  });

  describe('deleteCategory', () => {
    it('should delete category successfully when no products exist', async () => {
      // Create test category
      const testCategory = await prisma.category.create({
        data: {
          name: 'Test Delete Category',
          description: 'To be deleted',
        },
      });

      const result = await categoriesService.deleteCategory(testCategory.id);

      expect(result.message).toBe('Xóa danh mục thành công');

      // Verify category is deleted
      const deletedCategory = await prisma.category.findUnique({
        where: { id: testCategory.id },
      });
      expect(deletedCategory).toBeNull();
    });

    it('should throw error when category does not exist', async () => {
      await expect(categoriesService.deleteCategory(99999))
        .rejects
        .toMatchObject({
          statusCode: 404,
          message: 'Danh mục không tồn tại',
        });
    });

    it('should throw error when category has active products', async () => {
      // Create test category with product
      const testCategory = await prisma.category.create({
        data: {
          name: 'Test Category With Products',
        },
      });

      const testProduct = await prisma.product.create({
        data: {
          categoryId: testCategory.id,
          name: 'Test Product',
          price: 100000,
          stockQuantity: 10,
          isActive: true,
        },
      });

      await expect(categoriesService.deleteCategory(testCategory.id))
        .rejects
        .toMatchObject({
          statusCode: 400,
          message: 'Không thể xóa danh mục có sản phẩm',
        });

      // Clean up
      await prisma.product.delete({ where: { id: testProduct.id } });
    });
  });

  describe('getCategoryById', () => {
    it('should return category by ID', async () => {
      // Create test category
      const testCategory = await prisma.category.create({
        data: {
          name: 'Test Get Category',
          description: 'Test description',
        },
      });

      const result = await categoriesService.getCategoryById(testCategory.id);

      expect(result.id).toBe(testCategory.id);
      expect(result.name).toBe('Test Get Category');
      expect(result.description).toBe('Test description');
      expect(result._count.products).toBeDefined();
    });

    it('should throw error when category does not exist', async () => {
      await expect(categoriesService.getCategoryById(99999))
        .rejects
        .toMatchObject({
          statusCode: 404,
          message: 'Danh mục không tồn tại',
        });
    });
  });
});