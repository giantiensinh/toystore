import React, { useEffect, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { Spin } from 'antd';
import { useAuthStore } from '../store/auth.store';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { token, isLoading, loadUser, user } = useAuthStore();
  const hasLoaded = useRef(false);

  useEffect(() => {
    // Chỉ gọi loadUser 1 lần khi có token và chưa có user
    if (token && !user && !hasLoaded.current) {
      hasLoaded.current = true;
      loadUser();
    }
  }, [token, user, loadUser]);

  // Nếu không có token, redirect về login ngay
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Chỉ show spinner khi đang load VÀ chưa có user
  if (isLoading && !user) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
      }}>
        <Spin size="large" tip="Đang kiểm tra quyền truy cập..." />
      </div>
    );
  }

  // Nếu có token nhưng user không phải admin, redirect về login
  if (user && user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
