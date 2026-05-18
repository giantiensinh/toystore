import React, { useState } from 'react';
import {
  Typography,
  Table,
  Button,
  Space,
  Input,
  Select,
  Tag,
  Modal,
  Card,
  Row,
  Col,
  Popconfirm,
  Tabs,
} from 'antd';
import {
  ShoppingOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,

  EyeOutlined,
} from '@ant-design/icons';
import { useProducts, useCategories, useDeleteProduct, useDeleteCategory } from '../hooks/useProducts';
import ProductForm from '../components/ProductForm';
import CategoryForm from '../components/CategoryForm';

const { Title, Text } = Typography;
const { Search } = Input;
const { Option } = Select;
const { TabPane } = Tabs;

const ProductsPage: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>();
  const [isProductModalVisible, setIsProductModalVisible] = useState(false);
  const [isCategoryModalVisible, setIsCategoryModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('products');

  // Fetch data
  const { data: productsData, isLoading: productsLoading } = useProducts(
    currentPage,
    pageSize,
    searchText,
    selectedCategory
  );
  const { data: categoriesData, isLoading: categoriesLoading } = useCategories();
  const deleteProductMutation = useDeleteProduct();
  const deleteCategoryMutation = useDeleteCategory();

  const handleSearch = (value: string) => {
    setSearchText(value);
    setCurrentPage(1);
  };

  const handleCategoryChange = (value: number | undefined) => {
    setSelectedCategory(value);
    setCurrentPage(1);
  };

  const handleAddProduct = () => {
    setEditingProduct(null);
    setIsProductModalVisible(true);
  };

  const handleEditProduct = (product: any) => {
    setEditingProduct(product);
    setIsProductModalVisible(true);
  };

  const handleDeleteProduct = async (id: number) => {
    await deleteProductMutation.mutateAsync(id);
  };

  const handleAddCategory = () => {
    setEditingCategory(null);
    setIsCategoryModalVisible(true);
  };

  const handleEditCategory = (category: any) => {
    setEditingCategory(category);
    setIsCategoryModalVisible(true);
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: 'Tên sản phẩm',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: any) => (
        <Space direction="vertical" size={2}>
          <Text strong>{text}</Text>
          {record.category && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              {record.category.name}
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Giá',
      dataIndex: 'price',
      key: 'price',
      render: (price: number) => (
        <Text strong style={{ color: '#cf1322' }}>
          {price.toLocaleString('vi-VN')}đ
        </Text>
      ),
    },
    {
      title: 'Tồn kho',
      dataIndex: 'stockQuantity',
      key: 'stockQuantity',
      render: (quantity: number) => (
        <Tag color={quantity > 0 ? 'success' : 'error'}>
          {quantity} sản phẩm
        </Tag>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (isActive: boolean) => (
        <Tag color={isActive ? 'success' : 'default'}>
          {isActive ? 'Đang bán' : 'Ngừng bán'}
        </Tag>
      ),
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleDateString('vi-VN'),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            onClick={() => handleEditProduct(record)}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            onClick={() => handleEditProduct(record)}
          />
          <Popconfirm
            title="Xóa sản phẩm"
            description="Bạn có chắc chắn muốn xóa sản phẩm này?"
            onConfirm={() => handleDeleteProduct(record.id)}
            okText="Xóa"
            cancelText="Hủy"
          >
            <Button
              type="text"
              icon={<DeleteOutlined />}
              size="small"
              danger
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const categoryColumns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: 'Tên danh mục',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
      key: 'description',
      render: (text: string) => text || '—',
    },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => new Date(date).toLocaleDateString('vi-VN'),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            onClick={() => handleEditCategory(record)}
          />
          <Popconfirm
            title="Xóa danh mục"
            description="Bạn có chắc chắn muốn xóa danh mục này?"
            onConfirm={() => deleteCategoryMutation.mutate(record.id)}
            okText="Xóa"
            cancelText="Hủy"
          >
            <Button
              type="text"
              icon={<DeleteOutlined />}
              size="small"
              danger
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={2}>
        <ShoppingOutlined style={{ marginRight: 8 }} />
        Quản lý Sản phẩm
      </Title>
      <Text type="secondary">Quản lý danh mục sản phẩm và hàng hóa</Text>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        style={{ marginTop: 24 }}
      >
        <TabPane tab="Sản phẩm" key="products">
          <Card>
            <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
              <Col xs={24} sm={12} md={8}>
                <Search
                  placeholder="Tìm kiếm sản phẩm..."
                  allowClear
                  enterButton={<SearchOutlined />}
                  onSearch={handleSearch}
                  onChange={(e) => !e.target.value && handleSearch('')}
                />
              </Col>
              <Col xs={24} sm={12} md={8}>
                <Select
                  placeholder="Lọc theo danh mục"
                  allowClear
                  style={{ width: '100%' }}
                  onChange={handleCategoryChange}
                  loading={categoriesLoading}
                >
                  {categoriesData?.data?.map((category: any) => (
                    <Option key={category.id} value={category.id}>
                      {category.name}
                    </Option>
                  ))}
                </Select>
              </Col>
              <Col xs={24} md={8} style={{ textAlign: 'right' }}>
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={handleAddProduct}
                >
                  Thêm sản phẩm
                </Button>
              </Col>
            </Row>

            <Table
              columns={columns}
              dataSource={productsData?.data?.items || []}
              loading={productsLoading}
              rowKey="id"
              pagination={{
                current: currentPage,
                pageSize: pageSize,
                total: productsData?.data?.total || 0,
                showSizeChanger: true,
                showTotal: (total, range) =>
                  `${range[0]}-${range[1]} của ${total} sản phẩm`,
                onChange: (page, pageSize) => {
                  setCurrentPage(page);
                  setPageSize(pageSize);
                },
              }}
            />
          </Card>
        </TabPane>

        <TabPane tab="Danh mục" key="categories">
          <Card>
            <div style={{ marginBottom: 24, textAlign: 'right' }}>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddCategory}
              >
                Thêm danh mục
              </Button>
            </div>

            <Table
              columns={categoryColumns}
              dataSource={categoriesData?.data || []}
              loading={categoriesLoading}
              rowKey="id"
              pagination={{ pageSize: 10 }}
            />
          </Card>
        </TabPane>
      </Tabs>

      {/* Product Modal */}
      <Modal
        title={editingProduct ? 'Sửa sản phẩm' : 'Thêm sản phẩm mới'}
        open={isProductModalVisible}
        onCancel={() => setIsProductModalVisible(false)}
        footer={null}
        width={800}
        destroyOnClose
      >
        <ProductForm
          product={editingProduct}
          onSuccess={() => setIsProductModalVisible(false)}
          onCancel={() => setIsProductModalVisible(false)}
        />
      </Modal>

      {/* Category Modal */}
      <Modal
        title={editingCategory ? 'Sửa danh mục' : 'Thêm danh mục mới'}
        open={isCategoryModalVisible}
        onCancel={() => setIsCategoryModalVisible(false)}
        footer={null}
        width={600}
        destroyOnClose
      >
        <CategoryForm
          category={editingCategory}
          onSuccess={() => setIsCategoryModalVisible(false)}
          onCancel={() => setIsCategoryModalVisible(false)}
        />
      </Modal>
    </div>
  );
};

export default ProductsPage;