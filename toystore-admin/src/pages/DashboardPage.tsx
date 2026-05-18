import React from 'react';
import { Card, Row, Col, Statistic, Typography, Space, Spin, Tag } from 'antd';
import {
  ShoppingOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  DollarOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import { useSummaryReport } from '../hooks/useReports';
import { useOrders } from '../hooks/useOrders';
import { useUsers } from '../hooks/useUsers';
import { useProducts } from '../hooks/useProducts';
import dayjs from 'dayjs';

const { Title, Text } = Typography;

const DashboardPage: React.FC = () => {
  const today = dayjs().format('YYYY-MM-DD');
  const thirtyDaysAgo = dayjs().subtract(30, 'day').format('YYYY-MM-DD');

  const { data: summaryData, isLoading: summaryLoading } = useSummaryReport(thirtyDaysAgo, today);
  const { data: ordersData, isLoading: ordersLoading } = useOrders(1, 5);
  const { data: usersData, isLoading: usersLoading } = useUsers(1, 5);
  const { data: productsData, isLoading: productsLoading } = useProducts(1, 1);

  const summary = summaryData?.data;
  const recentOrders = ordersData?.data?.items || [];
  const recentUsers = usersData?.data?.items || [];
  const totalProducts = productsData?.data?.total || 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'gold';
      case 'paid': return 'blue';
      case 'processing': return 'orange';
      case 'shipped': return 'cyan';
      case 'delivered': return 'green';
      case 'cancelled': return 'red';
      default: return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Chờ TT';
      case 'paid': return 'Đã TT';
      case 'processing': return 'Xử lý';
      case 'shipped': return 'Đang giao';
      case 'delivered': return 'Đã giao';
      case 'cancelled': return 'Đã hủy';
      default: return status;
    }
  };

  return (
    <div>
      <Title level={2}>Dashboard</Title>
      <Text type="secondary">Tổng quan hệ thống ToyStore — 30 ngày gần nhất</Text>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Tổng sản phẩm"
              value={productsLoading ? undefined : totalProducts}
              prefix={<ShoppingOutlined />}
              valueStyle={{ color: '#3f8600' }}
              loading={productsLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Đơn hàng (30 ngày)"
              value={summaryLoading ? undefined : summary?.totalOrders}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#1890ff' }}
              loading={summaryLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Người dùng mới (30 ngày)"
              value={summaryLoading ? undefined : summary?.newUsers}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#722ed1' }}
              loading={summaryLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Doanh thu (30 ngày)"
              value={summaryLoading ? undefined : summary?.totalRevenue}
              prefix={<DollarOutlined />}
              suffix="đ"
              formatter={(value) =>
                typeof value === 'number' ? value.toLocaleString('vi-VN') : value
              }
              valueStyle={{ color: '#cf1322' }}
              loading={summaryLoading}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card
            title="Đơn hàng gần đây"
            extra={<a href="/orders">Xem tất cả</a>}
            style={{ height: '100%' }}
          >
            {ordersLoading ? (
              <div style={{ textAlign: 'center', padding: 24 }}>
                <Spin />
              </div>
            ) : recentOrders.length === 0 ? (
              <Text type="secondary">Chưa có đơn hàng nào</Text>
            ) : (
              <Space direction="vertical" style={{ width: '100%' }} size={12}>
                {recentOrders.map((order: any) => (
                  <div
                    key={order.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 0',
                      borderBottom: '1px solid #f0f0f0',
                    }}
                  >
                    <Space direction="vertical" size={2}>
                      <Text strong>
                        ORD-{order.id.toString().padStart(6, '0')}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {dayjs(order.createdAt).format('DD/MM/YYYY HH:mm')}
                      </Text>
                    </Space>
                    <Space>
                      <Tag color={getStatusColor(order.status)}>
                        {getStatusText(order.status)}
                      </Tag>
                      <Text strong style={{ color: '#cf1322' }}>
                        {Number(order.totalAmount).toLocaleString('vi-VN')}đ
                      </Text>
                    </Space>
                  </div>
                ))}
              </Space>
            )}
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            title="Người dùng mới đăng ký"
            extra={<a href="/users">Xem tất cả</a>}
            style={{ height: '100%' }}
          >
            {usersLoading ? (
              <div style={{ textAlign: 'center', padding: 24 }}>
                <Spin />
              </div>
            ) : recentUsers.length === 0 ? (
              <Text type="secondary">Chưa có người dùng nào</Text>
            ) : (
              <Space direction="vertical" style={{ width: '100%' }} size={12}>
                {recentUsers.map((user: any) => (
                  <div
                    key={user.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 0',
                      borderBottom: '1px solid #f0f0f0',
                    }}
                  >
                    <Space direction="vertical" size={2}>
                      <Text strong>{user.name}</Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {user.email}
                      </Text>
                    </Space>
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {dayjs(user.createdAt).format('DD/MM/YYYY')}
                    </Text>
                  </div>
                ))}
              </Space>
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Giá trị đơn TB"
              value={summaryLoading ? undefined : summary?.averageOrderValue}
              prefix={<RiseOutlined />}
              suffix="đ"
              formatter={(value) =>
                typeof value === 'number' ? value.toLocaleString('vi-VN') : value
              }
              valueStyle={{ color: '#fa8c16' }}
              loading={summaryLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card size="small">
            <Statistic
              title="Tổng người dùng"
              value={usersLoading ? undefined : usersData?.data?.total}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
              loading={usersLoading}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
