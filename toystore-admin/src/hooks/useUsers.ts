import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { usersApi, type UpdateUserStatusRequest } from '../api/users.api';

export const useUsers = (page: number = 1, limit: number = 20, search?: string) => {
  return useQuery({
    queryKey: ['users', page, limit, search],
    queryFn: () => usersApi.getUsers(page, limit, search),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useUserStats = () => {
  return useQuery({
    queryKey: ['userStats'],
    queryFn: () => usersApi.getUserStats(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useUpdateUserStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateUserStatusRequest }) =>
      usersApi.updateUserStatus(id, data),
    onSuccess: (_, variables) => {
      const action = variables.data.status === 'locked' ? 'khóa' : 'mở khóa';
      message.success(`${action} tài khoản thành công`);
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['userStats'] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || 'Cập nhật trạng thái thất bại');
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => usersApi.deleteUser(id),
    onSuccess: () => {
      message.success('Xóa tài khoản thành công');
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
    onError: (error: any) => {
      message.error(error.response?.data?.message || 'Xóa tài khoản thất bại');
    },
  });
};