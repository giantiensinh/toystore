import apiClient from './client';

export interface Product {
  id: number;
  categoryId: number;
  name: string;
  description?: string;
  price: number;
  stockQuantity: number;
  isActive: boolean;
  createdAt: string;
  category?: {
    id: number;
    name: string;
  };
  images?: Array<{
    id: number;
    imageUrl: string;
    isPrimary: boolean;
  }>;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  imageUrl?: string;
  createdAt: string;
}

export interface CreateProductRequest {
  name: string;
  description?: string;
  price: number;
  stockQuantity: number;
  categoryId: number;
}

export interface UpdateProductRequest {
  name?: string;
  description?: string;
  price?: number;
  stockQuantity?: number;
  categoryId?: number;
  isActive?: boolean;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  message: string;
}

export const productsApi = {
  // Lấy danh sách sản phẩm (admin)
  getProducts: async (
    page: number = 1,
    limit: number = 20,
    search?: string,
    categoryId?: number
  ): Promise<PaginatedResponse<Product>> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
      ...(categoryId && { categoryId: categoryId.toString() }),
    });

    const response = await apiClient.get(`/admin/products?${params}`);
    return response.data;
  },

  // Lấy chi tiết sản phẩm
  getProduct: async (id: number): Promise<{ success: boolean; data: Product; message: string }> => {
    const response = await apiClient.get(`/admin/products/${id}`);
    return response.data;
  },

  // Tạo sản phẩm mới
  createProduct: async (data: CreateProductRequest): Promise<{ success: boolean; data: Product; message: string }> => {
    const response = await apiClient.post('/products', data);
    return response.data;
  },

  // Cập nhật sản phẩm
  updateProduct: async (
    id: number,
    data: UpdateProductRequest
  ): Promise<{ success: boolean; data: Product; message: string }> => {
    const response = await apiClient.put(`/products/${id}`, data);
    return response.data;
  },

  // Xóa sản phẩm (soft delete)
  deleteProduct: async (id: number): Promise<{ success: boolean; data: null; message: string }> => {
    const response = await apiClient.delete(`/products/${id}`);
    return response.data;
  },

  // Upload hình ảnh sản phẩm
  uploadProductImage: async (
    productId: number,
    file: File
  ): Promise<{ success: boolean; data: any; message: string }> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await apiClient.post(`/products/${productId}/images`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Lấy danh sách danh mục
  getCategories: async (): Promise<{ success: boolean; data: Category[]; message: string }> => {
    const response = await apiClient.get('/categories');
    return response.data;
  },

  // Tạo danh mục mới
  createCategory: async (name: string, description?: string): Promise<{ success: boolean; data: Category; message: string }> => {
    const response = await apiClient.post('/categories', { name, description });
    return response.data;
  },

  // Cập nhật danh mục
  updateCategory: async (
    id: number,
    data: { name?: string; description?: string }
  ): Promise<{ success: boolean; data: Category; message: string }> => {
    const response = await apiClient.put(`/categories/${id}`, data);
    return response.data;
  },

  // Xóa danh mục
  deleteCategory: async (id: number): Promise<{ success: boolean; data: null; message: string }> => {
    const response = await apiClient.delete(`/categories/${id}`);
    return response.data;
  },
};