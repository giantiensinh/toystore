import apiClient from './client';

export interface RevenueData {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopProduct {
  productId: number;
  productName: string;
  categoryName: string;
  totalQuantity: number;
  totalRevenue: number;
}

export interface SummaryData {
  totalOrders: number;
  totalRevenue: number;
  newUsers: number;
  averageOrderValue: number;
}

export const reportsApi = {
  // Lấy doanh thu theo ngày
  getRevenue: async (
    startDate: string,
    endDate: string
  ): Promise<{ success: boolean; data: RevenueData[]; message: string }> => {
    const params = new URLSearchParams({
      startDate,
      endDate,
    });

    const response = await apiClient.get(`/admin/reports/revenue?${params}`);
    return response.data;
  },

  // Lấy top sản phẩm bán chạy
  getTopProducts: async (
    startDate: string,
    endDate: string,
    limit: number = 10
  ): Promise<{ success: boolean; data: TopProduct[]; message: string }> => {
    const params = new URLSearchParams({
      startDate,
      endDate,
      limit: limit.toString(),
    });

    const response = await apiClient.get(`/admin/reports/top-products?${params}`);
    return response.data;
  },

  // Lấy tổng quan
  getSummary: async (
    startDate: string,
    endDate: string
  ): Promise<{ success: boolean; data: SummaryData; message: string }> => {
    const params = new URLSearchParams({
      startDate,
      endDate,
    });

    const response = await apiClient.get(`/admin/reports/summary?${params}`);
    return response.data;
  },
};