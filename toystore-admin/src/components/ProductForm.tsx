import React, { useEffect } from 'react';
import { Form, Input, InputNumber, Select, Button, Upload, message, Space, Row, Col } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useCreateProduct, useUpdateProduct, useCategories } from '../hooks/useProducts';

const { TextArea } = Input;
const { Option } = Select;

interface ProductFormProps {
  product?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

const ProductForm: React.FC<ProductFormProps> = ({ product, onSuccess, onCancel }) => {
  const [form] = Form.useForm();
  const { data: categoriesData } = useCategories();
  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();

  useEffect(() => {
    if (product) {
      form.setFieldsValue({
        ...product,
        categoryId: product.categoryId || product.category?.id,
      });
    } else {
      form.resetFields();
    }
  }, [product, form]);

  const handleSubmit = async (values: any) => {
    try {
      if (product) {
        await updateProductMutation.mutateAsync({
          id: product.id,
          data: values,
        });
      } else {
        await createProductMutation.mutateAsync(values);
      }
      onSuccess();
    } catch (error) {
      // Error đã được xử lý trong mutation
    }
  };

  const normFile = (e: any) => {
    if (Array.isArray(e)) {
      return e;
    }
    return e?.fileList;
  };

  const beforeUpload = (file: File) => {
    const isJpgOrPng = file.type === 'image/jpeg' || file.type === 'image/png';
    if (!isJpgOrPng) {
      message.error('Chỉ chấp nhận file JPG/PNG!');
    }
    const isLt5M = file.size / 1024 / 1024 < 5;
    if (!isLt5M) {
      message.error('File phải nhỏ hơn 5MB!');
    }
    return isJpgOrPng && isLt5M;
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
      initialValues={{
        stockQuantity: 0,
        price: 0,
        isActive: true,
      }}
    >
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="name"
            label="Tên sản phẩm"
            rules={[
              { required: true, message: 'Vui lòng nhập tên sản phẩm!' },
              { max: 200, message: 'Tên sản phẩm không quá 200 ký tự!' },
            ]}
          >
            <Input placeholder="Nhập tên sản phẩm" />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            name="categoryId"
            label="Danh mục"
            rules={[{ required: true, message: 'Vui lòng chọn danh mục!' }]}
          >
            <Select placeholder="Chọn danh mục" loading={!categoriesData}>
              {categoriesData?.data?.map((category: any) => (
                <Option key={category.id} value={category.id}>
                  {category.name}
                </Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        name="description"
        label="Mô tả"
        rules={[{ max: 1000, message: 'Mô tả không quá 1000 ký tự!' }]}
      >
        <TextArea
          rows={4}
          placeholder="Nhập mô tả sản phẩm"
          maxLength={1000}
          showCount
        />
      </Form.Item>

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="price"
            label="Giá (VNĐ)"
            rules={[
              { required: true, message: 'Vui lòng nhập giá!' },
              {
                type: 'number',
                min: 1,
                message: 'Giá phải lớn hơn 0!',
              },
            ]}
          >
            <InputNumber<number>
              style={{ width: '100%' }}
              placeholder="Nhập giá sản phẩm"
              min={0}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(value) => {
                if (!value) return 0;
                const num = parseFloat(value.replace(/\$\s?|(,*)/g, ''));
                return isNaN(num) ? 0 : num;
              }}
            />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            name="stockQuantity"
            label="Số lượng tồn kho"
            rules={[
              { required: true, message: 'Vui lòng nhập số lượng!' },
              {
                type: 'number',
                min: 0,
                message: 'Số lượng không được âm!',
              },
            ]}
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="Nhập số lượng tồn kho"
              min={0}
            />
          </Form.Item>
        </Col>
      </Row>

      {!product && (
        <Form.Item
          name="images"
          label="Hình ảnh sản phẩm"
          valuePropName="fileList"
          getValueFromEvent={normFile}
          extra="Chỉ chấp nhận file JPG/PNG, tối đa 5MB"
        >
          <Upload
            name="image"
            listType="picture"
            beforeUpload={beforeUpload}
            maxCount={5}
          >
            <Button icon={<UploadOutlined />}>Chọn hình ảnh</Button>
          </Upload>
        </Form.Item>
      )}

      <Form.Item
        name="isActive"
        label="Trạng thái"
        initialValue={true}
      >
        <Select>
          <Option value={true}>Đang bán</Option>
          <Option value={false}>Ngừng bán</Option>
        </Select>
      </Form.Item>

      <Form.Item>
        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={onCancel}>
            Hủy
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={createProductMutation.isPending || updateProductMutation.isPending}
          >
            {product ? 'Cập nhật' : 'Tạo sản phẩm'}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default ProductForm;