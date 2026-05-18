import apiClient from './client';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'user' | 'admin';
  status: 'active' | 'locked';
  createdAt: string;
}

export interface UpdateUserStatusRequest {
  status: 'active' | 'locked';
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

export const usersApi = {
  // Lấy danh sách người dùng (admin)
  getUsers: async (
    page: number = 1,
    limit: number = 20,
    search?: string
  ): Promise<PaginatedResponse<User>> => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...(search && { search }),
    });

    const response = await apiClient.get(`/admin/users?${params}`);
    return response.data;
  },

  // Cập nhật trạng thái người dùng (khóa/mở khóa)
  updateUserStatus: async (
    id: number,
    data: UpdateUserStatusRequest
  ): Promise<{ success: boolean; data: User; message: string }> => {
    const response = await apiClient.put(`/admin/users/${id}/status`, data);
    return response.data;
  },

  // Xóa tài khoản người dùng
  deleteUser: async (id: number): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.delete(`/admin/users/${id}`);
    return response.data;
  },

  // Lấy thống kê người dùng
  getUserStats: async (): Promise<any> => {
    // TODO: Implement when backend supports this endpoint
    return {
      success: true,
      data: {
        total: 0,
        active: 0,
        locked: 0,
        newToday: 0,
        newThisMonth: 0,
      },
      message: 'Success',
    };
  },
};