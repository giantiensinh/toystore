import { PrismaClient, Product, ProductImage, Category } from '@prisma/client';
import { prisma as db } from '../../config/database';

export interface ProductFilters {
  categoryId?: number;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  limit?: number;
}

export interface CreateProductData {
  categoryId: number;
  name: string;
  description?: string;
  price: number;
  stockQuantity: number;
}

export interface UpdateProductData {
  categoryId?: number;
  name?: string;
  description?: string;
  price?: number;
  stockQuantity?: number;
}

export interface ProductWithDetails extends Product {
  images: ProductImage[];
  category: Category;
}

export interface PaginatedProducts {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class ProductsService {
  /**
   * List products with filters and pagination
   * Only returns active products (isActive = true)
   */
  async listProducts(filters: ProductFilters): Promise<PaginatedProducts> {
    const {
      categoryId,
      search,
      minPrice,
      maxPrice,
      page = 1,
      limit = 20,
    } = filters;

    // Build where clause
    const where: any = {
      isActive: true,
    };

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) {
        where.price.gte = minPrice;
      }
      if (maxPrice !== undefined) {
        where.price.lte = maxPrice;
      }
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const total = await db.product.count({ where });

    // Get products
    const products = await db.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        images: {
          where: { isPrimary: true },
          take: 1,
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get product details by ID
   * Includes all images and category information
   */
  async getProduct(id: number): Promise<ProductWithDetails | null> {
    const product = await db.product.findFirst({
      where: {
        id,
        isActive: true,
      },
      include: {
        images: {
          orderBy: [
            { isPrimary: 'desc' },
            { id: 'asc' },
          ],
        },
        category: true,
      },
    });

    return product;
  }

  /**
   * Create a new product
   * Validates price > 0
   */
  async createProduct(data: CreateProductData): Promise<Product> {
    // Validate price
    if (data.price <= 0) {
      throw new Error('Price must be greater than 0');
    }

    // Validate category exists
    const category = await db.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      throw new Error('Category not found');
    }

    const product = await db.product.create({
      data: {
        categoryId: data.categoryId,
        name: data.name,
        description: data.description,
        price: data.price,
        stockQuantity: data.stockQuantity,
      },
    });

    return product;
  }

  /**
   * Update product by ID
   * Validates price > 0 if provided
   */
  async updateProduct(id: number, data: UpdateProductData): Promise<Product | null> {
    // Check if product exists and is active
    const existingProduct = await db.product.findFirst({
      where: {
        id,
        isActive: true,
      },
    });

    if (!existingProduct) {
      return null;
    }

    // Validate price if provided
    if (data.price !== undefined && data.price <= 0) {
      throw new Error('Price must be greater than 0');
    }

    // Validate category if provided
    if (data.categoryId) {
      const category = await db.category.findUnique({
        where: { id: data.categoryId },
      });

      if (!category) {
        throw new Error('Category not found');
      }
    }

    const product = await db.product.update({
      where: { id },
      data,
    });

    return product;
  }

  /**
   * Soft delete product by setting isActive = false
   */
  async softDeleteProduct(id: number): Promise<Product | null> {
    // Check if product exists and is active
    const existingProduct = await db.product.findFirst({
      where: {
        id,
        isActive: true,
      },
    });

    if (!existingProduct) {
      return null;
    }

    const product = await db.product.update({
      where: { id },
      data: {
        isActive: false,
      },
    });

    return product;
  }

  /**
   * Upload image for a product
   * Creates ProductImage record with the file path
   */
  async uploadImage(
    productId: number,
    imageUrl: string,
    isPrimary: boolean = false
  ): Promise<ProductImage> {
    // Check if product exists and is active
    const product = await db.product.findFirst({
      where: {
        id: productId,
        isActive: true,
      },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // If setting as primary, unset other primary images
    if (isPrimary) {
      await db.productImage.updateMany({
        where: { productId },
        data: { isPrimary: false },
      });
    }

    const productImage = await db.productImage.create({
      data: {
        productId,
        imageUrl,
        isPrimary,
      },
    });

    return productImage;
  }

  /**
   * Get all products for admin (including inactive)
   */
  async getAllProductsForAdmin(filters: ProductFilters): Promise<PaginatedProducts> {
    const {
      categoryId,
      search,
      minPrice,
      maxPrice,
      page = 1,
      limit = 20,
    } = filters;

    // Build where clause (no isActive filter for admin)
    const where: any = {};

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (search) {
      where.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) {
        where.price.gte = minPrice;
      }
      if (maxPrice !== undefined) {
        where.price.lte = maxPrice;
      }
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const total = await db.product.count({ where });

    // Get products
    const products = await db.product.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        images: {
          where: { isPrimary: true },
          take: 1,
        },
        category: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get search suggestions by query string
   */
  async getSuggestions(query: string): Promise<Array<{ id: number; name: string; categoryName: string }>> {
    if (!query || query.trim().length < 2) {
      throw { status: 400, message: 'Từ khóa phải có ít nhất 2 ký tự' };
    }
    const products = await db.product.findMany({
      where: {
        isActive: true,
        name: { contains: query.trim(), mode: 'insensitive' },
      },
      take: 8,
      select: {
        id: true,
        name: true,
        category: { select: { name: true } },
      },
    });
    return products.map((p) => ({ id: p.id, name: p.name, categoryName: p.category.name }));
  }

  /**
   * Get product by ID for admin (including inactive)
   */
  async getProductForAdmin(id: number): Promise<ProductWithDetails | null> {
    const product = await db.product.findUnique({
      where: { id },
      include: {
        images: {
          orderBy: [
            { isPrimary: 'desc' },
            { id: 'asc' },
          ],
        },
        category: true,
      },
    });

    return product;
  }
}

export const productsService = new ProductsService();