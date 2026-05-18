import { create } from 'zustand';
import { authApi } from '../api/auth.api';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  token: localStorage.getItem('admin_token'),
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.login({ email, password });
      
      // Kiểm tra role admin
      if (response.data.user.role !== 'admin') {
        throw new Error('Bạn không có quyền truy cập admin');
      }

      // Lưu token và user vào localStorage
      localStorage.setItem('admin_token', response.data.token);
      localStorage.setItem('admin_user', JSON.stringify(response.data.user));
      
      set({
        user: response.data.user,
        token: response.data.token,
        isLoading: false,
      });
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Đăng nhập thất bại';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  logout: () => {
    authApi.logout();
    set({ user: null, token: null });
  },

  loadUser: async () => {
    const token = get().token;
    if (!token) return;

    set({ isLoading: true });
    try {
      const response = await authApi.getMe();
      if (response.data.role !== 'admin') {
        get().logout();
        throw new Error('Bạn không có quyền truy cập admin');
      }
      set({ user: response.data, isLoading: false });
    } catch (error) {
      get().logout();
      set({ isLoading: false });
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));