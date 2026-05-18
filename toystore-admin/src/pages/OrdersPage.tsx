import React, { useState } from 'react';
import {
  Typography,
  Table,
  Button,
  Space,
  Tag,
  Modal,
  Descriptions,
  Select,
  DatePicker,
  Card,
  Row,
  Col,
  Statistic,
  Popconfirm,
  Tooltip,
} from 'antd';
import {
  ShoppingCartOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  TruckOutlined,
  CheckOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useOrders, useUpdateOrderStatus, useDeleteOrder } from '../hooks/useOrders';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const OrdersPage: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>();
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isModalVisible, setIsModalVisible] = useState(false);

  // Fetch data
  const { data: ordersData, isLoading: ordersLoading } = useOrders(
    currentPage,
    pageSize,
    selectedStatus,
    dateRange?.[0]?.format('YYYY-MM-DD'),
    dateRange?.[1]?.format('YYYY-MM-DD')
  );
  const updateOrderStatusMutation = useUpdateOrderStatus();
  const deleteOrderMutation = useDeleteOrder();

  const handleViewOrder = (order: any) => {
    setSelectedOrder(order);
    setIsModalVisible(true);
  };

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    await updateOrderStatusMutation.mutateAsync({
      id: orderId,
      data: { status: newStatus as any },
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'gold';
      case 'paid':
        return 'blue';
      case 'processing':
        return 'orange';
      case 'shipped':
        return 'cyan';
      case 'delivered':
        return 'green';
      case 'cancelled':
        return 'red';
      default:
        return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Chờ thanh toán';
      case 'paid':
        return 'Đã thanh toán';
      case 'processing':
        return 'Đang xử lý';
      case 'shipped':
        return 'Đang giao hàng';
      case 'delivered':
        return 'Đã giao hàng';
      case 'cancelled':
        return 'Đã hủy';
      default:
        return status;
    }
  };

  const getNextStatusOptions = (currentStatus: string) => {
    switch (currentStatus) {
      case 'pending':
        return [
          { value: 'paid', label: 'Đã thanh toán', icon: <CheckCircleOutlined /> },
          { value: 'cancelled', label: 'Hủy đơn', icon: <CloseCircleOutlined /> },
        ];
      case 'paid':
        return [
          { value: 'processing', label: 'Đang xử lý', icon: <CheckCircleOutlined /> },
          { value: 'cancelled', label: 'Hủy đơn', icon: <CloseCircleOutlined /> },
        ];
      case 'processing':
        return [
          { value: 'shipped', label: 'Đang giao hàng', icon: <TruckOutlined /> },
          { value: 'cancelled', label: 'Hủy đơn', icon: <CloseCircleOutlined /> },
        ];
      case 'shipped':
        return [
          { value: 'delivered', label: 'Đã giao hàng', icon: <CheckOutlined /> },
        ];
      default:
        return [];
    }
  };

  const columns = [
    {
      title: 'Mã đơn',
      dataIndex: 'id',
      key: 'id',
      render: (id: number) => `ORD-${id.toString().padStart(6, '0')}`,
    },
    {
      title: 'Khách hàng',
      key: 'customer',
      render: (_: any, record: any) => (
        <Space direction="vertical" size={2}>
          <Text strong>{record.user?.name || 'Khách hàng'}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.user?.email || '—'}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Tổng tiền',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amount: number) => (
        <Text strong style={{ color: '#cf1322' }}>
          {Number(amount).toLocaleString('vi-VN')}đ
        </Text>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string, record: any) => {
        const nextOptions = getNextStatusOptions(status);
        return (
          <Space>
            <Tag color={getStatusColor(status)}>
              {getStatusText(status)}
            </Tag>
            {nextOptions.length > 0 && (
              <Select
                size="small"
                placeholder="Cập nhật"
                style={{ width: 120 }}
                onChange={(value) => handleStatusChange(record.id, value)}
                loading={updateOrderStatusMutation.isPending}
              >
                {nextOptions.map((option) => (
                  <Option key={option.value} value={option.value}>
                    <Space>
                      {option.icon}
                      {option.label}
                    </Space>
                  </Option>
                ))}
              </Select>
            )}
          </Space>
        );
      },
    },
    {
      title: 'Ngày đặt',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('DD/MM/YYYY HH:mm'),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => {
        const canDelete = record.status === 'delivered' || record.status === 'cancelled';
        return (
          <Space>
            <Button
              type="text"
              icon={<EyeOutlined />}
              size="small"
              onClick={() => handleViewOrder(record)}
            >
              Chi tiết
            </Button>
            <Tooltip title={canDelete ? 'Xóa đơn hàng' : 'Chỉ xóa được đơn đã giao hoặc đã hủy'}>
              <Popconfirm
                title="Xóa đơn hàng"
                description={`Bạn có chắc muốn xóa đơn hàng ORD-${record.id.toString().padStart(6, '0')}? Hành động này không thể hoàn tác.`}
                onConfirm={() => deleteOrderMutation.mutateAsync(record.id)}
                okText="Xóa"
                okButtonProps={{ danger: true }}
                cancelText="Hủy"
                disabled={!canDelete}
              >
                <Button
                  type="text"
                  icon={<DeleteOutlined />}
                  size="small"
                  danger
                  disabled={!canDelete}
                  loading={deleteOrderMutation.isPending}
                />
              </Popconfirm>
            </Tooltip>
          </Space>
        );
      },
    },
  ];

  const statusStats = {
    pending: ordersData?.data?.items?.filter((o: any) => o.status === 'pending').length || 0,
    paid: ordersData?.data?.items?.filter((o: any) => o.status === 'paid').length || 0,
    processing: ordersData?.data?.items?.filter((o: any) => o.status === 'processing').length || 0,
    shipped: ordersData?.data?.items?.filter((o: any) => o.status === 'shipped').length || 0,
    delivered: ordersData?.data?.items?.filter((o: any) => o.status === 'delivered').length || 0,
    cancelled: ordersData?.data?.items?.filter((o: any) => o.status === 'cancelled').length || 0,
  };

  return (
    <div>
      <Title level={2}>
        <ShoppingCartOutlined style={{ marginRight: 8 }} />
        Quản lý Đơn hàng
      </Title>
      <Text type="secondary">Theo dõi và xử lý đơn hàng của khách hàng</Text>

      {/* Statistics */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} sm={12} md={4}>
          <Card size="small">
            <Statistic
              title="Chờ thanh toán"
              value={statusStats.pending}
              valueStyle={{ color: getStatusColor('pending') }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={4}>
          <Card size="small">
            <Statistic
              title="Đã thanh toán"
              value={statusStats.paid}
              valueStyle={{ color: getStatusColor('paid') }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={4}>
          <Card size="small">
            <Statistic
              title="Đang xử lý"
              value={statusStats.processing}
              valueStyle={{ color: getStatusColor('processing') }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={4}>
          <Card size="small">
            <Statistic
              title="Đang giao"
              value={statusStats.shipped}
              valueStyle={{ color: getStatusColor('shipped') }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={4}>
          <Card size="small">
            <Statistic
              title="Đã giao"
              value={statusStats.delivered}
              valueStyle={{ color: getStatusColor('delivered') }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={4}>
          <Card size="small">
            <Statistic
              title="Đã hủy"
              value={statusStats.cancelled}
              valueStyle={{ color: getStatusColor('cancelled') }}
            />
          </Card>
        </Col>
      </Row>

      {/* Filters */}
      <Card style={{ marginTop: 24 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} md={6}>
            <Select
              placeholder="Lọc theo trạng thái"
              allowClear
              style={{ width: '100%' }}
              onChange={setSelectedStatus}
              value={selectedStatus}
            >
              <Option value="pending">Chờ thanh toán</Option>
              <Option value="paid">Đã thanh toán</Option>
              <Option value="processing">Đang xử lý</Option>
              <Option value="shipped">Đang giao hàng</Option>
              <Option value="delivered">Đã giao hàng</Option>
              <Option value="cancelled">Đã hủy</Option>
            </Select>
          </Col>
          <Col xs={24} sm={12} md={10}>
            <RangePicker
              style={{ width: '100%' }}
              format="DD/MM/YYYY"
              onChange={(dates) => setDateRange(dates as any)}
              value={dateRange}
            />
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Button
              type="primary"
              onClick={() => {
                setSelectedStatus(undefined);
                setDateRange(null);
                setCurrentPage(1);
              }}
            >
              Xóa bộ lọc
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Orders Table */}
      <Card style={{ marginTop: 24 }}>
        <Table
          columns={columns}
          dataSource={ordersData?.data?.items || []}
          loading={ordersLoading}
          rowKey="id"
          pagination={{
            current: currentPage,
            pageSize: pageSize,
            total: ordersData?.data?.total || 0,
            showSizeChanger: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} của ${total} đơn hàng`,
            onChange: (page, pageSize) => {
              setCurrentPage(page);
              setPageSize(pageSize);
            },
          }}
        />
      </Card>

      {/* Order Detail Modal */}
      <Modal
        title={`Chi tiết đơn hàng ORD-${selectedOrder?.id?.toString().padStart(6, '0')}`}
        open={isModalVisible}
        onCancel={() => setIsModalVisible(false)}
        footer={
          selectedOrder && (selectedOrder.status === 'delivered' || selectedOrder.status === 'cancelled') ? (
            <Popconfirm
              title="Xóa đơn hàng vĩnh viễn"
              description="Hành động này sẽ xóa toàn bộ lịch sử đơn hàng và không thể hoàn tác!"
              onConfirm={async () => {
                await deleteOrderMutation.mutateAsync(selectedOrder.id);
                setIsModalVisible(false);
              }}
              okText="Xóa vĩnh viễn"
              okButtonProps={{ danger: true }}
              cancelText="Hủy"
            >
              <Button
                danger
                icon={<DeleteOutlined />}
                loading={deleteOrderMutation.isPending}
              >
                Xóa đơn hàng
              </Button>
            </Popconfirm>
          ) : null
        }
        width={800}
      >
        {selectedOrder && (
          <>
            <Descriptions column={2} bordered style={{ marginBottom: 24 }}>
              <Descriptions.Item label="Khách hàng" span={2}>
                {selectedOrder.user?.name}
                <br />
                <Text type="secondary">{selectedOrder.user?.email}</Text>
                <br />
                <Text type="secondary">{selectedOrder.user?.phone || '—'}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={getStatusColor(selectedOrder.status)}>
                  {getStatusText(selectedOrder.status)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Tổng tiền">
                <Text strong style={{ color: '#cf1322', fontSize: 16 }}>
                  {Number(selectedOrder.totalAmount).toLocaleString('vi-VN')}đ
                </Text>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày đặt">
                {dayjs(selectedOrder.createdAt).format('DD/MM/YYYY HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="Cập nhật lần cuối">
                {dayjs(selectedOrder.updatedAt).format('DD/MM/YYYY HH:mm')}
              </Descriptions.Item>
              <Descriptions.Item label="Địa chỉ giao hàng" span={2}>
                {selectedOrder.shippingAddress}
              </Descriptions.Item>
            </Descriptions>

            <Title level={5}>Sản phẩm trong đơn</Title>
            <Table
              dataSource={selectedOrder.items || []}
              columns={[
                {
                  title: 'Sản phẩm',
                  key: 'productName',
                  render: (_: any, record: any) =>
                    record.product?.name || record.productName || '—',
                },
                { title: 'Số lượng', dataIndex: 'quantity', key: 'quantity' },
                {
                  title: 'Đơn giá',
                  dataIndex: 'unitPrice',
                  key: 'unitPrice',
                  render: (price: number) => `${Number(price).toLocaleString('vi-VN')}đ`,
                },
                {
                  title: 'Thành tiền',
                  key: 'total',
                  render: (_: any, record: any) =>
                    `${(record.quantity * Number(record.unitPrice)).toLocaleString('vi-VN')}đ`,
                },
              ]}
              pagination={false}
              style={{ marginBottom: 24 }}
            />

            {selectedOrder.payment && (
              <>
                <Title level={5}>Thông tin thanh toán</Title>
                <Descriptions column={2} bordered>
                  <Descriptions.Item label="Mã giao dịch">
                    {selectedOrder.payment.transactionId || '—'}
                  </Descriptions.Item>
                  <Descriptions.Item label="Trạng thái">
                    <Tag color={selectedOrder.payment.status === 'success' ? 'green' : 'red'}>
                      {selectedOrder.payment.status === 'success' ? 'Thành công' : 'Thất bại'}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Số tiền">
                    {Number(selectedOrder.payment.amount).toLocaleString('vi-VN')}đ
                  </Descriptions.Item>
                  <Descriptions.Item label="Thời gian">
                    {dayjs(selectedOrder.payment.createdAt).format('DD/MM/YYYY HH:mm')}
                  </Descriptions.Item>
                </Descriptions>
              </>
            )}
          </>
        )}
      </Modal>
    </div>
  );
};

export default OrdersPage;