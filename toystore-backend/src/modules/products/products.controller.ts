import { Request, Response } from 'express';
import { productsService } from './products.service';
import { sendSuccess, sendError } from '../../utils/response';
import {
  createProductSchema,
  updateProductSchema,
  productListQuerySchema,
  productIdSchema,
  CreateProductRequest,
  UpdateProductRequest,
} from './products.validation';
import { AuthRequest } from '../../middleware/auth.middleware';

export class ProductsController {
  /**
   * GET /products - List products with filters and pagination (Public)
   */
  async listProducts(req: Request, res: Response): Promise<void> {
    try {
      // Validate query parameters
      const queryValidation = productListQuerySchema.safeParse(req.query);
      
      if (!queryValidation.success) {
        sendError(res, 400, 'Invalid query parameters', queryValidation.error.errors);
        return;
      }

      const filters = queryValidation.data;
      const result = await productsService.listProducts(filters);

      sendSuccess(
        res,
        {
          items: result.products,
          total: result.pagination.total,
          page: result.pagination.page,
          limit: result.pagination.limit,
          totalPages: result.pagination.totalPages,
        },
        'Products retrieved successfully'
      );
    } catch (error) {
      console.error('Error listing products:', error);
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * GET /products/:id - Get product details (Public)
   */
  async getProduct(req: Request, res: Response): Promise<void> {
    try {
      // Validate product ID
      const paramValidation = productIdSchema.safeParse(req.params);
      
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const { id } = paramValidation.data;
      const product = await productsService.getProduct(id);

      if (!product) {
        sendError(res, 404, 'Product not found');
        return;
      }

      sendSuccess(res, product, 'Product retrieved successfully');
    } catch (error) {
      console.error('Error getting product:', error);
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * POST /products - Create product (Admin only)
   */
  async createProduct(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Validate request body
      const bodyValidation = createProductSchema.safeParse(req.body);
      
      if (!bodyValidation.success) {
        sendError(res, 400, 'Invalid product data', bodyValidation.error.errors);
        return;
      }

      const productData: CreateProductRequest = bodyValidation.data;
      const product = await productsService.createProduct(productData);

      sendSuccess(res, product, 'Product created successfully', 201);
    } catch (error) {
      console.error('Error creating product:', error);
      
      if (error instanceof Error) {
        if (error.message === 'Price must be greater than 0') {
          sendError(res, 400, error.message);
          return;
        }
        if (error.message === 'Category not found') {
          sendError(res, 400, error.message);
          return;
        }
      }
      
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * PUT /products/:id - Update product (Admin only)
   */
  async updateProduct(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Validate product ID
      const paramValidation = productIdSchema.safeParse(req.params);
      
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      // Validate request body
      const bodyValidation = updateProductSchema.safeParse(req.body);
      
      if (!bodyValidation.success) {
        sendError(res, 400, 'Invalid product data', bodyValidation.error.errors);
        return;
      }

      const { id } = paramValidation.data;
      const updateData: UpdateProductRequest = bodyValidation.data;
      
      const product = await productsService.updateProduct(id, updateData);

      if (!product) {
        sendError(res, 404, 'Product not found');
        return;
      }

      sendSuccess(res, product, 'Product updated successfully');
    } catch (error) {
      console.error('Error updating product:', error);
      
      if (error instanceof Error) {
        if (error.message === 'Price must be greater than 0') {
          sendError(res, 400, error.message);
          return;
        }
        if (error.message === 'Category not found') {
          sendError(res, 400, error.message);
          return;
        }
      }
      
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * DELETE /products/:id - Soft delete product (Admin only)
   */
  async deleteProduct(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Validate product ID
      const paramValidation = productIdSchema.safeParse(req.params);
      
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const { id } = paramValidation.data;
      const product = await productsService.softDeleteProduct(id);

      if (!product) {
        sendError(res, 404, 'Product not found');
        return;
      }

      sendSuccess(res, product, 'Product deleted successfully');
    } catch (error) {
      console.error('Error deleting product:', error);
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * POST /products/:id/images - Upload product image (Admin only)
   */
  async uploadImage(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Validate product ID
      const paramValidation = productIdSchema.safeParse(req.params);
      
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      // Check if file was uploaded
      if (!req.file) {
        sendError(res, 400, 'No image file provided');
        return;
      }

      const { id } = paramValidation.data;
      const imageUrl = `/uploads/${req.file.filename}`;
      const isPrimary = req.body.isPrimary === 'true';

      const productImage = await productsService.uploadImage(id, imageUrl, isPrimary);

      sendSuccess(res, productImage, 'Image uploaded successfully', 201);
    } catch (error) {
      console.error('Error uploading image:', error);
      
      if (error instanceof Error && error.message === 'Product not found') {
        sendError(res, 404, error.message);
        return;
      }
      
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * GET /products/suggestions?q=... - Search suggestions (Public)
   */
  async getSuggestions(req: Request, res: Response): Promise<void> {
    try {
      const query = req.query.q as string;
      const suggestions = await productsService.getSuggestions(query);
      sendSuccess(res, suggestions, 'Lấy gợi ý tìm kiếm thành công');
    } catch (error: any) {
      if (error?.status) {
        sendError(res, error.status, error.message);
        return;
      }
      sendError(res, 500, 'Internal server error');
    }
  }

  /**
   * GET /admin/products - List all products for admin (including inactive)
   */
  async listProductsForAdmin(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Validate query parameters
      const queryValidation = productListQuerySchema.safeParse(req.query);
      
      if (!queryValidation.success) {
        sendError(res, 400, 'Invalid query parameters', queryValidation.error.errors);
        return;
      }

      const filters = queryValidation.data;
      const result = await productsService.getAllProductsForAdmin(filters);

      // Normalize to frontend-expected format
      sendSuccess(
        res,
        {
          items: result.products,
          total: result.pagination.total,
          page: result.pagination.page,
          limit: result.pagination.limit,
          totalPages: result.pagination.totalPages,
        },
        'Products retrieved successfully'
      );
    } catch (error) {
      console.error('Error listing products for admin:', error);
      sendError(res, 500, 'Internal server error');
    }
  }
  async getProductForAdmin(req: AuthRequest, res: Response): Promise<void> {
    try {
      // Validate product ID
      const paramValidation = productIdSchema.safeParse(req.params);
      
      if (!paramValidation.success) {
        sendError(res, 400, 'Invalid product ID', paramValidation.error.errors);
        return;
      }

      const { id } = paramValidation.data;
      const product = await productsService.getProductForAdmin(id);

      if (!product) {
        sendError(res, 404, 'Product not found');
        return;
      }

      sendSuccess(res, product, 'Product retrieved successfully');
    } catch (error) {
      console.error('Error getting product for admin:', error);
      sendError(res, 500, 'Internal server error');
    }
  }
}

export const productsController = new ProductsController();