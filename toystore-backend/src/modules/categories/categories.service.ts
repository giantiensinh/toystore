import { prisma } from '../../config/database';

/**
 * Categories Service
 * Handles category management operations
 */

export interface CreateCategoryData {
  name: string;
  description?: string;
  imageUrl?: string;
}

export interface UpdateCategoryData {
  name?: string;
  description?: string;
  imageUrl?: string;
}

export class CategoriesService {
  /**
   * Get all categories
   * @returns List of all categories
   */
  async getAllCategories() {
    const categories = await prisma.category.findMany({
      orderBy: {
        createdAt: 'desc',
      },
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        createdAt: true,
        _count: {
          select: {
            products: {
              where: {
                isActive: true,
              },
            },
          },
        },
      },
    });

    return categories;
  }

  /**
   * Get category by ID
   * @param id - Category ID
   * @returns Category details
   */
  async getCategoryById(id: number) {
    const category = await prisma.category.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        createdAt: true,
        _count: {
          select: {
            products: {
              where: {
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!category) {
      throw {
        statusCode: 404,
        message: 'Danh mục không tồn tại',
      };
    }

    return category;
  }

  /**
   * Create a new category
   * @param data - Category data
   * @returns Created category
   */
  async createCategory(data: CreateCategoryData) {
    // Check if category name already exists
    const existingCategory = await prisma.category.findFirst({
      where: {
        name: {
          equals: data.name,
          mode: 'insensitive',
        },
      },
    });

    if (existingCategory) {
      throw {
        statusCode: 409,
        message: 'Tên danh mục đã tồn tại',
      };
    }

    const category = await prisma.category.create({
      data: {
        name: data.name,
        description: data.description,
        imageUrl: data.imageUrl,
      },
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        createdAt: true,
        _count: {
          select: {
            products: {
              where: {
                isActive: true,
              },
            },
          },
        },
      },
    });

    return category;
  }

  /**
   * Update category
   * @param id - Category ID
   * @param data - Update data
   * @returns Updated category
   */
  async updateCategory(id: number, data: UpdateCategoryData) {
    // Check if category exists
    const existingCategory = await prisma.category.findUnique({
      where: { id },
    });

    if (!existingCategory) {
      throw {
        statusCode: 404,
        message: 'Danh mục không tồn tại',
      };
    }

    // Check if new name conflicts with existing category (if name is being updated)
    if (data.name && data.name !== existingCategory.name) {
      const nameConflict = await prisma.category.findFirst({
        where: {
          name: {
            equals: data.name,
            mode: 'insensitive',
          },
          id: {
            not: id,
          },
        },
      });

      if (nameConflict) {
        throw {
          statusCode: 409,
          message: 'Tên danh mục đã tồn tại',
        };
      }
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl }),
      },
      select: {
        id: true,
        name: true,
        description: true,
        imageUrl: true,
        createdAt: true,
        _count: {
          select: {
            products: {
              where: {
                isActive: true,
              },
            },
          },
        },
      },
    });

    return category;
  }

  /**
   * Delete category
   * @param id - Category ID
   */
  async deleteCategory(id: number) {
    // Check if category exists
    const existingCategory = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            products: {
              where: {
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!existingCategory) {
      throw {
        statusCode: 404,
        message: 'Danh mục không tồn tại',
      };
    }

    // Check if category has active products
    if (existingCategory._count.products > 0) {
      throw {
        statusCode: 400,
        message: 'Không thể xóa danh mục có sản phẩm',
      };
    }

    await prisma.category.delete({
      where: { id },
    });

    return {
      message: 'Xóa danh mục thành công',
    };
  }
}

export const categoriesService = new CategoriesService();