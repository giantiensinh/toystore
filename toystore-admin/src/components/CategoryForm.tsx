import React, { useEffect } from 'react';
import { Form, Input, Button, Space } from 'antd';
import { useCreateCategory, useUpdateCategory } from '../hooks/useProducts';

const { TextArea } = Input;

interface CategoryFormProps {
  category?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

const CategoryForm: React.FC<CategoryFormProps> = ({ category, onSuccess, onCancel }) => {
  const [form] = Form.useForm();
  const createCategoryMutation = useCreateCategory();
  const updateCategoryMutation = useUpdateCategory();

  useEffect(() => {
    if (category) {
      form.setFieldsValue(category);
    } else {
      form.resetFields();
    }
  }, [category, form]);

  const handleSubmit = async (values: any) => {
    try {
      if (category) {
        await updateCategoryMutation.mutateAsync({
          id: category.id,
          data: values,
        });
      } else {
        await createCategoryMutation.mutateAsync(values);
      }
      onSuccess();
    } catch (error) {
      // Error đã được xử lý trong mutation
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
    >
      <Form.Item
        name="name"
        label="Tên danh mục"
        rules={[
          { required: true, message: 'Vui lòng nhập tên danh mục!' },
          { max: 100, message: 'Tên danh mục không quá 100 ký tự!' },
        ]}
      >
        <Input placeholder="Nhập tên danh mục" />
      </Form.Item>

      <Form.Item
        name="description"
        label="Mô tả"
        rules={[{ max: 500, message: 'Mô tả không quá 500 ký tự!' }]}
      >
        <TextArea
          rows={3}
          placeholder="Nhập mô tả danh mục"
          maxLength={500}
          showCount
        />
      </Form.Item>

      <Form.Item>
        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
          <Button onClick={onCancel}>
            Hủy
          </Button>
          <Button
            type="primary"
            htmlType="submit"
            loading={createCategoryMutation.isPending || updateCategoryMutation.isPending}
          >
            {category ? 'Cập nhật' : 'Tạo danh mục'}
          </Button>
        </Space>
      </Form.Item>
    </Form>
  );
};

export default CategoryForm;