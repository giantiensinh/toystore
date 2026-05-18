/**
 * Mock Data Store - In-memory data storage for development mode
 * 
 * This module provides in-memory data storage that can be used
 * instead of PostgreSQL when running in mock mode.
 * 
 * Usage: MOCK_MODE=true npm run dev
 */

export interface MockUser {
  id: string;
  email: string;
  password: string; // hashed
  name: string;
  phone?: string;
  address?: string;
  role: 'user' | 'admin';
  createdAt: Date;
}

export interface MockProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  images: string[];
  stockQuantity: number;
  averageRating: number;
  reviewCount: number;
  videoUrl?: string;
  createdAt: Date;
}

export interface MockCategory {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
}

export interface MockCart {
  id: string;
  userId: string;
  items: MockCartItem[];
}

export interface MockCartItem {
  id: string;
  productId: string;
  quantity: number;
}

export interface MockOrder {
  id: string;
  userId: string;
  items: MockOrderItem[];
  totalAmount: number;
  shippingAddress: string;
  status: 'pending' | 'processing' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}

export interface MockOrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

// In-memory data stores
export const mockUsers: MockUser[] = [];
export const mockProducts: MockProduct[] = [];
export const mockCategories: MockCategory[] = [];
export const mockCarts: Map<string, MockCart> = new Map();
export const mockOrders: Map<string, MockOrder[]> = new Map();

// Counter for generating IDs
let userIdCounter = 1;
let productIdCounter = 1;
let categoryIdCounter = 1;
let cartIdCounter = 1;
let orderIdCounter = 1;
let cartItemIdCounter = 1;
let orderItemIdCounter = 1;

const generateId = (prefix: string, counter: number): string => {
  return `${prefix}_${counter}`;
};

// Initialize with seed data
export const initializeMockData = (): void => {
  // Clear existing data
  mockUsers.length = 0;
  mockProducts.length = 0;
  mockCategories.length = 0;
  mockCarts.clear();
  mockOrders.clear();
  
  // Reset counters
  userIdCounter = 1;
  productIdCounter = 1;
  categoryIdCounter = 1;
  cartIdCounter = 1;
  orderIdCounter = 1;
  cartItemIdCounter = 1;
  orderItemIdCounter = 1;

  // Add default admin user (password: admin123)
  mockUsers.push({
    id: generateId('user', userIdCounter++),
    email: 'admin@toystore.com',
    password: '$2a$10$JIFVbuC./dCCVwI0u6ywRenIbhP.1ccLesJ2bqlSZ7A/NSFmxgdAy', // 'admin123'
    name: 'Admin',
    role: 'admin',
    createdAt: new Date()
  });

  // Add default user (password: user123)
  mockUsers.push({
    id: generateId('user', userIdCounter++),
    email: 'user@toystore.com',
    password: '$2a$10$uEfM99FWc2zTStkpoybuIux461fGqRr4J3EbIVx6tXKxmdcCGMzuy', // 'user123'
    name: 'Người dùng',
    role: 'user',
    createdAt: new Date()
  });

  // Add sample categories
  mockCategories.push(
    { 
      id: generateId('cat', categoryIdCounter++), 
      name: 'Đồ chơi', 
      description: 'Các loại đồ chơi cho bé', 
      imageUrl: 'https://picsum.photos/200/200?random=1' 
    },
    { 
      id: generateId('cat', categoryIdCounter++), 
      name: 'Sách', 
      description: 'Sách thiếu nhi và sách giáo dục', 
      imageUrl: 'https://picsum.photos/200/200?random=2' 
    },
    { 
      id: generateId('cat', categoryIdCounter++), 
      name: 'Văn phòng phẩm', 
      description: 'Bút, vở, giấy và các dụng cụ học tập', 
      imageUrl: 'https://picsum.photos/200/200?random=3' 
    }
  );

  // Add sample products
  const categories = mockCategories;
  mockProducts.push(
    { 
      id: generateId('prod', productIdCounter++), 
      name: 'Xe hơi điều khiển từ xa', 
      description: 'Xe hơi RC cao cấp, tốc độ cao, pin trâu', 
      price: 299000, 
      categoryId: categories[0].id, 
      images: ['https://picsum.photos/400/400?random=10'],
      stockQuantity: 10,
      averageRating: 4.5,
      reviewCount: 20,
      createdAt: new Date() 
    },
    { 
      id: generateId('prod', productIdCounter++), 
      name: 'Búp bê Barbie', 
      description: 'Búp bê xinh xắn cho bé gái', 
      price: 199000, 
      categoryId: categories[0].id, 
      images: ['https://picsum.photos/400/400?random=11'],
      stockQuantity: 15,
      averageRating: 4.2,
      reviewCount: 15,
      createdAt: new Date() 
    },
    { 
      id: generateId('prod', productIdCounter++), 
      name: 'Lego City', 
      description: 'Đồ chơi lắp ráp Lego City cho bé', 
      price: 450000, 
      categoryId: categories[0].id, 
      images: ['https://picsum.photos/400/400?random=12'],
      stockQuantity: 8,
      averageRating: 4.8,
      reviewCount: 30,
      createdAt: new Date() 
    },
    { 
      id: generateId('prod', productIdCounter++), 
      name: 'Truyện cổ tích Việt Nam', 
      description: 'Tuyển tập truyện cổ tích hay nhất', 
      price: 49000, 
      categoryId: categories[1].id, 
      images: ['https://picsum.photos/400/400?random=13'],
      stockQuantity: 20,
      averageRating: 4.6,
      reviewCount: 25,
      createdAt: new Date() 
    },
    { 
      id: generateId('prod', productIdCounter++), 
      name: 'Sách tiếng Anh cho trẻ', 
      description: 'Học tiếng Anh qua truyện', 
      price: 79000, 
      categoryId: categories[1].id, 
      images: ['https://picsum.photos/400/400?random=14'],
      stockQuantity: 12,
      averageRating: 4.3,
      reviewCount: 18,
      createdAt: new Date() 
    },
    { 
      id: generateId('prod', productIdCounter++), 
      name: 'Bút chì và bút màu', 
      description: 'Bộ bút vẽ cao cấp cho bé', 
      price: 65000, 
      categoryId: categories[2].id, 
      images: ['https://picsum.photos/400/400?random=15'],
      stockQuantity: 25,
      averageRating: 4.1,
      reviewCount: 10,
      createdAt: new Date() 
    },
    { 
      id: generateId('prod', productIdCounter++), 
      name: 'Vở bài tập', 
      description: 'Vở bài tập chất lượng cao', 
      price: 15000, 
      categoryId: categories[2].id, 
      images: ['https://picsum.photos/400/400?random=16'],
      stockQuantity: 50,
      averageRating: 4.0,
      reviewCount: 5,
      createdAt: new Date() 
    }
  );

  console.log('✅ Mock data initialized:', {
    users: mockUsers.length,
    products: mockProducts.length,
    categories: mockCategories.length
  });
};

// Helper functions
export const findUserByEmail = (email: string): MockUser | undefined => {
  return mockUsers.find(u => u.email === email);
};

export const findUserById = (id: string): MockUser | undefined => {
  return mockUsers.find(u => u.id === id);
};

export const findProductById = (id: string): MockProduct | undefined => {
  return mockProducts.find(p => p.id === id);
};

export const findProductsByCategory = (categoryId: string): MockProduct[] => {
  return mockProducts.filter(p => p.categoryId === categoryId);
};

export const findCategoryById = (id: string): MockCategory | undefined => {
  return mockCategories.find(c => c.id === id);
};

export const getNextUserId = (): string => generateId('user', userIdCounter++);
export const getNextProductId = (): string => generateId('prod', productIdCounter++);
export const getNextCategoryId = (): string => generateId('cat', categoryIdCounter++);
export const getNextCartId = (): string => generateId('cart', cartIdCounter++);
export const getNextOrderId = (): string => generateId('order', orderIdCounter++);
export const getNextCartItemId = (): string => generateId('cartitem', cartItemIdCounter++);
export const getNextOrderItemId = (): string => generateId('orderitem', orderItemIdCounter++);