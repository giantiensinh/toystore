import apiClient from './client';

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: number;
  userId: number;
  user?: {
    id: number;
    name: string;
    email: string;
    phone?: string;
  };
  totalAmount: number;
  status: 'pending' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  shippingAddress: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  payment?: {
    id: number;
    status: string;
    transactionId?: string;
    amount: number;
    createdAt: string;
  };
}

export interface UpdateOrderStatusRequest {
  status: Order['status'];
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

export const ordersApi = {
  // Lấy danh sách đơn hàng (admin)
  getOrders: async (
    page: number = 1,
    limit: number = 20,
    status?: string,
    startDate?: string,
    endDate?: string
  ): Promise<PaginatedResponse<Order>> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(status && { status }),
      ...(startDate && { startDate }),
      ...(endDate && { endDate }),
    });

    const response = await apiClient.get(`/admin/orders?${params}`);
    return response.data;
  },

  // Lấy chi tiết đơn hàng
  getOrder: async (id: number): Promise<{ success: boolean; data: Order; message: string }> => {
    const response = await apiClient.get(`/orders/${id}`);
    return response.data;
  },

  // Cập nhật trạng thái đơn hàng
  updateOrderStatus: async (
    id: number,
    data: UpdateOrderStatusRequest
  ): Promise<{ success: boolean; data: Order; message: string }> => {
    const response = await apiClient.put(`/admin/orders/${id}/status`, data);
    return response.data;
  },

  // Xóa đơn hàng (chỉ delivered hoặc cancelled)
  deleteOrder: async (id: number): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.delete(`/admin/orders/${id}`);
    return response.data;
  },

  // Lấy lịch sử trạng thái đơn hàng
  getOrderStatusHistory: async (_id: number): Promise<any> => {
    // TODO: Implement when backend supports this endpoint
    return { success: true, data: [], message: 'Success' };
  },
};