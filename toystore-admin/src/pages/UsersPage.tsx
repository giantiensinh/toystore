import React, { useState } from 'react';
import {
  Typography,
  Table,
  Button,
  Space,
  Tag,
  Input,
  Card,
  Row,
  Col,
  Statistic,
  Popconfirm,
  Modal,
  Descriptions,
  Avatar,
} from 'antd';
import {
  UserOutlined,
  SearchOutlined,
  LockOutlined,
  UnlockOutlined,
  EyeOutlined,
  UserAddOutlined,
  UserDeleteOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useUsers, useUpdateUserStatus, useDeleteUser } from '../hooks/useUsers';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Search } = Input;

const UsersPage: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  // Fetch data
  const { data: usersData, isLoading: usersLoading } = useUsers(
    currentPage,
    pageSize,
    searchText
  );
  const updateUserStatusMutation = useUpdateUserStatus();
  const deleteUserMutation = useDeleteUser();

  const handleSearch = (value: string) => {
    setSearchText(value);
    setCurrentPage(1);
  };

  const handleToggleUserStatus = async (user: any) => {
    const newStatus = user.status === 'active' ? 'locked' : 'active';
    await updateUserStatusMutation.mutateAsync({
      id: user.id,
      data: { status: newStatus },
    });
  };

  const handleViewUser = (user: any) => {
    setSelectedUser(user);
    setIsModalVisible(true);
  };

  const handleDeleteUser = async (userId: number) => {
    await deleteUserMutation.mutateAsync(userId);
    setIsModalVisible(false);
  };

  const getStatusColor = (status: string) => {
    return status === 'active' ? 'success' : 'error';
  };

  const getStatusText = (status: string) => {
    return status === 'active' ? 'Hoạt động' : 'Đã khóa';
  };

  const getRoleColor = (role: string) => {
    return role === 'admin' ? 'purple' : 'blue';
  };

  const getRoleText = (role: string) => {
    return role === 'admin' ? 'Quản trị viên' : 'Người dùng';
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: 'Người dùng',
      key: 'user',
      render: (_: any, record: any) => (
        <Space>
          <Avatar
            icon={<UserOutlined />}
            style={{ backgroundColor: record.role === 'admin' ? '#722ed1' : '#1890ff' }}
          />
          <Space direction="vertical" size={2}>
            <Text strong>{record.name}</Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.email}
            </Text>
          </Space>
        </Space>
      ),
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'phone',
      key: 'phone',
      render: (phone: string) => phone || '—',
    },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => (
        <Tag color={getRoleColor(role)}>
          {getRoleText(role)}
        </Tag>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string, record: any) => (
        <Space>
          <Tag color={getStatusColor(status)}>
            {getStatusText(status)}
          </Tag>
          <Popconfirm
            title={status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
            description={`Bạn có chắc chắn muốn ${status === 'active' ? 'khóa' : 'mở khóa'} tài khoản này?`}
            onConfirm={() => handleToggleUserStatus(record)}
            okText={status === 'active' ? 'Khóa' : 'Mở khóa'}
            cancelText="Hủy"
          >
            <Button
              type="text"
              icon={status === 'active' ? <LockOutlined /> : <UnlockOutlined />}
              size="small"
              danger={status === 'active'}
            />
          </Popconfirm>
        </Space>
      ),
    },
    {
      title: 'Ngày đăng ký',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('DD/MM/YYYY'),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            onClick={() => handleViewUser(record)}
          >
            Xem
          </Button>
          <Popconfirm
            title="Xóa tài khoản"
            description={`Bạn có chắc chắn muốn xóa tài khoản "${record.name}"? Hành động này không thể hoàn tác.`}
            onConfirm={() => handleDeleteUser(record.id)}
            okText="Xóa"
            okButtonProps={{ danger: true }}
            cancelText="Hủy"
          >
            <Button
              type="text"
              icon={<DeleteOutlined />}
              size="small"
              danger
              loading={deleteUserMutation.isPending}
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // Calculate statistics
  const stats = {
    total: usersData?.data?.total || 0,
    active: usersData?.data?.items?.filter((u: any) => u.status === 'active').length || 0,
    locked: usersData?.data?.items?.filter((u: any) => u.status === 'locked').length || 0,
    admin: usersData?.data?.items?.filter((u: any) => u.role === 'admin').length || 0,
    user: usersData?.data?.items?.filter((u: any) => u.role === 'user').length || 0,
  };

  return (
    <div>
      <Title level={2}>
        <UserOutlined style={{ marginRight: 8 }} />
        Quản lý Người dùng
      </Title>
      <Text type="secondary">Quản lý tài khoản khách hàng và phân quyền</Text>

      {/* Statistics */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} sm={12} md={6}>
          <Card size="small">
            <Statistic
              title="Tổng người dùng"
              value={stats.total}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size="small">
            <Statistic
              title="Đang hoạt động"
              value={stats.active}
              prefix={<UserAddOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size="small">
            <Statistic
              title="Đã khóa"
              value={stats.locked}
              prefix={<UserDeleteOutlined />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size="small">
            <Statistic
              title="Quản trị viên"
              value={stats.admin}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card style={{ marginTop: 24 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={16} md={12}>
            <Search
              placeholder="Tìm kiếm theo tên hoặc email..."
              allowClear
              enterButton={<SearchOutlined />}
              onSearch={handleSearch}
              onChange={(e) => !e.target.value && handleSearch('')}
            />
          </Col>
          <Col xs={24} sm={8} md={12} style={{ textAlign: 'right' }}>
            <Button
              onClick={() => {
                setSearchText('');
                setCurrentPage(1);
              }}
            >
              Xóa bộ lọc
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Users Table */}
      <Card style={{ marginTop: 24 }}>
        <Table
          columns={columns}
          dataSource={usersData?.data?.items || []}
          loading={usersLoading}
          rowKey="id"
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: usersData?.data?.total || 0,
            showSizeChanger: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} của ${total} người dùng`,
            onChange: (page, pageSize) => {
              setCurrentPage(page);
              setPageSize(pageSize);
            },
          }}
        />
      </Card>

      {/* User Detail Modal */}
      <Modal
        title="Chi tiết người dùng"
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={null}
        width={600}
      >
        {selectedUser && (
          <>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <Avatar
                size={80}
                icon={<UserOutlined />}
                style={{
                  backgroundColor: selectedUser.role === 'admin' ? '#722ed1' : '#1890ff',
                  marginBottom: 16,
                }}
              />
              <Title level={3}>{selectedUser.name}</Title>
              <Text type="secondary">{selectedUser.email}</Text>
            </div>

            <Descriptions column={1} bordered>
              <Descriptions.Item label="Vai trò">
                <Tag color={getRoleColor(selectedUser.role)}>
                  {getRoleText(selectedUser.role)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={getStatusColor(selectedUser.status)}>
                  {getStatusText(selectedUser.status)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Số điện thoại">
                {selectedUser.phone || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ">
                {selectedUser.address || '—'}
              </Descriptions.Item>
              <Descriptions.Item label="Ngày đăng ký">
                {dayjs(selectedUser.createdAt).format('DD/MM/YYYY HH:mm')}
              </Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 24, textAlign: 'center', display: 'flex', gap: 12, justifyContent: 'center' }}>
              <Popconfirm
                title={selectedUser.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                description={`Bạn có chắc chắn muốn ${selectedUser.status === 'active' ? 'khóa' : 'mở khóa'} tài khoản này?`}
                onConfirm={() => {
                  handleToggleUserStatus(selectedUser);
                  setIsModalVisible(false);
                }}
                okText={selectedUser.status === 'active' ? 'Khóa' : 'Mở khóa'}
                cancelText="Hủy"
              >
                <Button
                  type={selectedUser.status === 'active' ? 'default' : 'primary'}
                  danger={selectedUser.status === 'active'}
                  icon={selectedUser.status === 'active' ? <LockOutlined /> : <UnlockOutlined />}
                >
                  {selectedUser.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                </Button>
              </Popconfirm>

              <Popconfirm
                title="Xóa tài khoản vĩnh viễn"
                description="Hành động này sẽ xóa toàn bộ dữ liệu của người dùng và không thể hoàn tác!"
                onConfirm={() => handleDeleteUser(selectedUser.id)}
                okText="Xóa vĩnh viễn"
                okButtonProps={{ danger: true }}
                cancelText="Hủy"
              >
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  loading={deleteUserMutation.isPending}
                >
                  Xóa tài khoản
                </Button>
              </Popconfirm>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default UsersPage;