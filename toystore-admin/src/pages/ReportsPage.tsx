import React, { useState } from 'react';
import {
  Typography,
  Card,
  Row,
  Col,
  Statistic,
  DatePicker,
  Button,
  Table,
  Space,
  Select,
  Alert,
} from 'antd';
import {
  BarChartOutlined,
  DollarOutlined,
  ShoppingCartOutlined,
  UserOutlined,
  LineChartOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { useRevenueReport, useTopProductsReport, useSummaryReport } from '../hooks/useReports';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

const ReportsPage: React.FC = () => {
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().subtract(30, 'day'),
    dayjs(),
  ]);
  const [topProductsLimit, setTopProductsLimit] = useState(10);

  // Fetch reports
  const startDate = dateRange[0].format('YYYY-MM-DD');
  const endDate = dateRange[1].format('YYYY-MM-DD');

  const { data: revenueData, isLoading: revenueLoading } = useRevenueReport(startDate, endDate);
  const { data: topProductsData, isLoading: topProductsLoading } = useTopProductsReport(
    startDate,
    endDate,
    topProductsLimit
  );
  const { data: summaryData, isLoading: summaryLoading } = useSummaryReport(startDate, endDate);

  const handleExport = () => {
    // TODO: Implement export functionality
    console.log('Exporting reports...');
  };

  const formatCurrency = (value: number) => {
    return `${value.toLocaleString('vi-VN')}đ`;
  };

  const revenueChartData = revenueData?.data?.map((item) => ({
    date: dayjs(item.date).format('DD/MM'),
    revenue: item.revenue,
    orders: item.orders,
    fullDate: item.date,
  })) || [];

  const topProductsTableData = topProductsData?.data?.map((product, index) => ({
    key: index + 1,
    rank: index + 1,
    ...product,
  })) || [];

  const summary = summaryData?.data || {
    totalOrders: 0,
    totalRevenue: 0,
    newUsers: 0,
    averageOrderValue: 0,
  };

  const columns = [
    {
      title: 'STT',
      dataIndex: 'rank',
      key: 'rank',
      width: 60,
    },
    {
      title: 'Sản phẩm',
      dataIndex: 'productName',
      key: 'productName',
      render: (text: string, record: any) => (
        <Space direction="vertical" size={2}>
          <Text strong>{text}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {record.categoryName}
          </Text>
        </Space>
      ),
    },
    {
      title: 'Số lượng bán',
      dataIndex: 'totalQuantity',
      key: 'totalQuantity',
      render: (quantity: number) => (
        <Text strong>{quantity.toLocaleString('vi-VN')}</Text>
      ),
    },
    {
      title: 'Doanh thu',
      dataIndex: 'totalRevenue',
      key: 'totalRevenue',
      render: (revenue: number) => (
        <Text strong style={{ color: '#cf1322' }}>
          {formatCurrency(revenue)}
        </Text>
      ),
    },
  ];

  return (
    <div>
      <Title level={2}>
        <BarChartOutlined style={{ marginRight: 8 }} />
        Báo cáo & Thống kê
      </Title>
      <Text type="secondary">Phân tích doanh thu và hiệu suất kinh doanh</Text>

      {/* Date Range Picker */}
      <Card style={{ marginTop: 24 }}>
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={12} md={8}>
            <Text strong>Chọn khoảng thời gian:</Text>
            <RangePicker
              style={{ width: '100%', marginTop: 8 }}
              value={dateRange}
              onChange={(dates) => dates && setDateRange(dates as any)}
              format="DD/MM/YYYY"
            />
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Text strong>Số lượng top sản phẩm:</Text>
            <Select
              style={{ width: '100%', marginTop: 8 }}
              value={topProductsLimit}
              onChange={setTopProductsLimit}
            >
              <Option value={5}>Top 5</Option>
              <Option value={10}>Top 10</Option>
              <Option value={20}>Top 20</Option>
            </Select>
          </Col>
          <Col xs={24} md={8} style={{ textAlign: 'right' }}>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={handleExport}
              disabled={revenueLoading || topProductsLoading || summaryLoading}
            >
              Xuất báo cáo
            </Button>
          </Col>
        </Row>
      </Card>

      {/* Summary Cards */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Tổng đơn hàng"
              value={summary.totalOrders}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#1890ff' }}
              loading={summaryLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Tổng doanh thu"
              value={summary.totalRevenue}
              prefix={<DollarOutlined />}
              formatter={(value) => formatCurrency(value as number)}
              valueStyle={{ color: '#52c41a' }}
              loading={summaryLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Người dùng mới"
              value={summary.newUsers}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#722ed1' }}
              loading={summaryLoading}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Giá trị đơn trung bình"
              value={summary.averageOrderValue}
              prefix={<LineChartOutlined />}
              formatter={(value) => formatCurrency(value as number)}
              valueStyle={{ color: '#fa8c16' }}
              loading={summaryLoading}
            />
          </Card>
        </Col>
      </Row>

      {/* Revenue Chart */}
      <Card
        title="Doanh thu theo ngày"
        style={{ marginTop: 24 }}
        loading={revenueLoading}
      >
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={revenueChartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis yAxisId="left" />
            <YAxis yAxisId="right" orientation="right" />
            <Tooltip
              formatter={(value: any, name: any) => {
                if (name === 'revenue') {
                  return [formatCurrency(value), 'Doanh thu'];
                }
                return [value, 'Số đơn'];
              }}
              labelFormatter={(label) => `Ngày: ${label}`}
            />
            <Legend />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="revenue"
              name="Doanh thu"
              stroke="#8884d8"
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="orders"
              name="Số đơn hàng"
              stroke="#82ca9d"
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {/* Top Products */}
      <Row gutter={[16, 16]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card
            title="Top sản phẩm bán chạy"
            loading={topProductsLoading}
          >
            <Table
              columns={columns}
              dataSource={topProductsTableData}
              pagination={false}
              scroll={{ y: 400 }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title="Doanh thu theo tháng"
            loading={revenueLoading}
          >
            <ResponsiveContainer width="100%" height={400}>
              <BarChart
                data={revenueChartData.reduce((acc: any[], item) => {
                  const month = dayjs(item.fullDate).format('MM/YYYY');
                  const existing = acc.find((i) => i.month === month);
                  if (existing) {
                    existing.revenue += item.revenue;
                    existing.orders += item.orders;
                  } else {
                    acc.push({
                      month,
                      revenue: item.revenue,
                      orders: item.orders,
                    });
                  }
                  return acc;
                }, [])}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip
                  formatter={(value: any) => [
                    formatCurrency(value),
                    'Doanh thu',
                  ]}
                />
                <Legend />
                <Bar
                  dataKey="revenue"
                  name="Doanh thu"
                  fill="#8884d8"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Insights */}
      <Card title="Phân tích & Đề xuất" style={{ marginTop: 24 }}>
        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Alert
              message="Thời gian bán chạy"
              description={
                revenueChartData.length > 0
                  ? `Ngày ${revenueChartData.reduce((max, item) =>
                      item.revenue > max.revenue ? item : max
                    ).date} có doanh thu cao nhất`
                  : 'Chưa có dữ liệu'
              }
              type="info"
              showIcon
            />
          </Col>
          <Col xs={24} md={12}>
            <Alert
              message="Sản phẩm nổi bật"
              description={
                topProductsTableData.length > 0
                  ? `${topProductsTableData[0]?.productName} là sản phẩm bán chạy nhất`
                  : 'Chưa có dữ liệu'
              }
              type="success"
              showIcon
            />
          </Col>
          <Col xs={24} md={12}>
            <Alert
              message="Tăng trưởng"
              description={
                revenueChartData.length > 1
                  ? `Doanh thu tăng ${(
                      ((revenueChartData[revenueChartData.length - 1]?.revenue || 0) -
                        (revenueChartData[0]?.revenue || 0)) /
                      (revenueChartData[0]?.revenue || 1) *
                      100
                    ).toFixed(1)}% so với đầu kỳ`
                  : 'Chưa có dữ liệu'
              }
              type="warning"
              showIcon
            />
          </Col>
          <Col xs={24} md={12}>
            <Alert
              message="Khuyến nghị"
              description="Tập trung quảng bá các sản phẩm top bán chạy và tối ưu hóa trải nghiệm mua sắm"
              type="info"
              showIcon
            />
          </Col>
        </Row>
      </Card>
    </div>
  );
};

export default ReportsPage;