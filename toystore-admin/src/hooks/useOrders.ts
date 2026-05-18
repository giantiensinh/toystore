import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { ordersApi, type UpdateOrderStatusRequest } from '../api/orders.api';

export const useOrders = (
  page: number = 1,
  limit: number = 20,
  status?: string,
  startDate?: string,
  endDate?: string
) => {
  return useQuery({
    queryKey: ['orders', page, limit, status, startDate, endDate],
    queryFn: () => ordersApi.getOrders(page, limit, status, startDate, endDate),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

export const useOrder = (id: number) => {
  return useQuery({
    queryKey: ['order', id],
    queryFn: () => ordersApi.getOrder(id),
    enabled: !!id,
  });
};

export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateOrderStatusRequest }) =>
      ordersApi.updateOrderStatus(id, data),
    onSuccess: (_, variables) => {
      message.success('Cập nhật trạng thái đơn hàng thành công');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', variables.id] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || 'Cập nhật trạng thái thất bại');
    },
  });
};

export const useDeleteOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => ordersApi.deleteOrder(id),
    onSuccess: () => {
      message.success('Xóa đơn hàng thành công');
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || 'Xóa đơn hàng thất bại');
    },
  });
};