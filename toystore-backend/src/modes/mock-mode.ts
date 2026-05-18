/**
 * Mock Mode Router - Simplified backend for development
 * No PostgreSQL, Docker, or Prisma required.
 * Usage: MOCK_MODE=true in .env, then npm run start:mock
 */

import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
  mockUsers, mockProducts, mockCategories, mockCarts, mockOrders,
  initializeMockData, findUserByEmail, findUserById, findProductById,
  findCategoryById, getNextUserId, getNextCartId, getNextOrderId,
  getNextCartItemId, getNextOrderItemId, MockUser, MockOrder,
} from '../mock-data';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'toystore-mock-secret-key-2024';

let dataInitialized = false;
const ensureData = () => {
  if (!dataInitialized) { initializeMockData(); dataInitialized = true; }
};

// ── Middleware ────────────────────────────────────────────────────────────────

const authMw = (req: Request, res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) { res.status(401).json({ success: false, message: 'No token provided' }); return; }
  try {
    const decoded = jwt.verify(header.split(' ')[1], JWT_SECRET) as { userId: string; role: string };
    (req as any).user = decoded;
    next();
  } catch { res.status(401).json({ success: false, message: 'Invalid token' }); }
};

const adminMw = (req: Request, res: Response, next: NextFunction): void => {
  const user = (req as any).user;
  if (!user || user.role !== 'admin') { res.status(403).json({ success: false, message: 'Admin access required' }); return; }
  next();
};

// ── Health ────────────────────────────────────────────────────────────────────

router.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', mode: 'mock', timestamp: new Date().toISOString() });
});

// ── Auth ──────────────────────────────────────────────────────────────────────

router.post('/auth/register', async (req: Request, res: Response): Promise<void> => {
  ensureData();
  const { email, password, name, phone, address } = req.body;
  if (!email || !password || !name) { res.status(400).json({ success: false, message: 'Email, password và tên là bắt buộc' }); return; }
  if (findUserByEmail(email)) { res.status(400).json({ success: false, message: 'Email đã tồn tại' }); return; }
  const hashed = await bcrypt.hash(password, 10);
  const user: MockUser = { id: getNextUserId(), email, password: hashed, name, phone, address, role: 'user', createdAt: new Date() };
  mockUsers.push(user);
  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ success: true, data: { user: { id: user.id, email, name, role: user.role, phone, address }, token } });
});

router.post('/auth/login', async (req: Request, res: Response): Promise<void> => {
  ensureData();
  const { email, password } = req.body;
  if (!email || !password) { res.status(400).json({ success: false, message: 'Email và mật khẩu là bắt buộc' }); return; }
  const user = findUserByEmail(email);
  if (!user) { res.status(401).json({ success: false, message: 'Thông tin đăng nhập không đúng' }); return; }
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) { res.status(401).json({ success: false, message: 'Thông tin đăng nhập không đúng' }); return; }
  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ success: true, data: { user: { id: user.id, email: user.email, name: user.name, role: user.role, phone: user.phone, address: user.address }, token } });
});

router.get('/auth/me', authMw, (req: Request, res: Response): void => {
  ensureData();
  const user = findUserById((req as any).user.userId);
  if (!user) { res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' }); return; }
  res.json({ success: true, data: { id: user.id, email: user.email, name: user.name, role: user.role, phone: user.phone, address: user.address } });
});

router.put('/auth/me', authMw, async (req: Request, res: Response): Promise<void> => {
  ensureData();
  const user = findUserById((req as any).user.userId);
  if (!user) { res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' }); return; }
  const { name, phone, address } = req.body;
  if (name) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  res.json({ success: true, data: { id: user.id, email: user.email, name: user.name, role: user.role, phone: user.phone, address: user.address } });
});

router.put('/auth/change-password', authMw, async (req: Request, res: Response): Promise<void> => {
  ensureData();
  const user = findUserById((req as any).user.userId);
  if (!user) { res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' }); return; }
  const { oldPassword, newPassword } = req.body;
  const valid = await bcrypt.compare(oldPassword, user.password);
  if (!valid) { res.status(401).json({ success: false, message: 'Mật khẩu hiện tại không đúng' }); return; }
  user.password = await bcrypt.hash(newPassword, 10);
  res.json({ success: true, message: 'Đổi mật khẩu thành công' });
});

// ── Categories ────────────────────────────────────────────────────────────────

router.get('/categories', (_req: Request, res: Response) => {
  ensureData();
  res.json({ success: true, data: mockCategories });
});

router.get('/categories/:id', (req: Request, res: Response): void => {
  ensureData();
  const cat = findCategoryById(req.params.id as string);
  if (!cat) { res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' }); return; }
  res.json({ success: true, data: cat });
});

router.post('/categories', authMw, adminMw, (req: Request, res: Response): void => {
  ensureData();
  const { name, description } = req.body;
  if (!name) { res.status(400).json({ success: false, message: 'Tên danh mục là bắt buộc' }); return; }
  const cat = { id: `cat_${Date.now()}`, name, description: description || '', imageUrl: '' };
  mockCategories.push(cat);
  res.status(201).json({ success: true, data: cat });
});

router.put('/categories/:id', authMw, adminMw, (req: Request, res: Response): void => {
  ensureData();
  const cat = findCategoryById(req.params.id as string);
  if (!cat) { res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' }); return; }
  const { name, description } = req.body;
  if (name) cat.name = name;
  if (description !== undefined) cat.description = description;
  res.json({ success: true, data: cat });
});

router.delete('/categories/:id', authMw, adminMw, (req: Request, res: Response): void => {
  ensureData();
  const idx = mockCategories.findIndex(c => c.id === req.params.id);
  if (idx === -1) { res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' }); return; }
  mockCategories.splice(idx, 1);
  res.json({ success: true, data: null });
});

// ── Products ──────────────────────────────────────────────────────────────────

router.get('/products/suggestions', (req: Request, res: Response): void => {
  ensureData();
  const q = req.query.q as string;
  if (!q || q.length < 2) { res.status(400).json({ success: false, message: 'Từ khóa phải có ít nhất 2 ký tự' }); return; }
  const results = mockProducts
    .filter(p => p.name.toLowerCase().includes(q.toLowerCase()))
    .slice(0, 8)
    .map(p => ({ id: p.id, name: p.name, categoryName: findCategoryById(p.categoryId)?.name || '', imageUrl: p.images[0] }));
  res.json({ success: true, data: results });
});

router.get('/products', (req: Request, res: Response) => {
  ensureData();
  let products = [...mockProducts];
  if (req.query.categoryId) products = products.filter(p => p.categoryId === req.query.categoryId);
  if (req.query.search) {
    const s = (req.query.search as string).toLowerCase();
    products = products.filter(p => p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s));
  }
  if (req.query.minPrice) products = products.filter(p => p.price >= Number(req.query.minPrice));
  if (req.query.maxPrice) products = products.filter(p => p.price <= Number(req.query.maxPrice));
  res.json({ success: true, data: products });
});

router.get('/products/:id', (req: Request, res: Response): void => {
  ensureData();
  const product = findProductById(req.params.id as string);
  if (!product) { res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' }); return; }
  res.json({ success: true, data: product });
});

// ── Admin Products ────────────────────────────────────────────────────────────

router.get('/admin/products', authMw, adminMw, (req: Request, res: Response) => {
  ensureData();
  let products = [...mockProducts];
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const search = req.query.search as string;
  const categoryId = req.query.categoryId as string;

  if (search) {
    const s = search.toLowerCase();
    products = products.filter(p => p.name.toLowerCase().includes(s));
  }
  if (categoryId) products = products.filter(p => p.categoryId === categoryId);

  const total = products.length;
  const items = products.slice((page - 1) * limit, page * limit).map(p => ({
    ...p,
    isActive: true,
    category: findCategoryById(p.categoryId) ? { id: p.categoryId, name: findCategoryById(p.categoryId)!.name } : null,
    images: p.images.map((url, i) => ({ id: i + 1, imageUrl: url, isPrimary: i === 0 })),
  }));

  res.json({ success: true, data: { items, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

router.get('/admin/products/:id', authMw, adminMw, (req: Request, res: Response): void => {
  ensureData();
  const product = findProductById(req.params.id as string);
  if (!product) { res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' }); return; }
  res.json({ success: true, data: { ...product, isActive: true, category: findCategoryById(product.categoryId), images: product.images.map((url, i) => ({ id: i + 1, imageUrl: url, isPrimary: i === 0 })) } });
});

router.post('/products', authMw, adminMw, (req: Request, res: Response): void => {
  ensureData();
  const { name, description, price, stockQuantity, categoryId } = req.body;
  if (!name || !price || !categoryId) { res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' }); return; }
  const product = {
    id: `prod_${Date.now()}`, name, description: description || '', price: Number(price),
    categoryId, images: [], stockQuantity: Number(stockQuantity) || 0,
    averageRating: 0, reviewCount: 0, createdAt: new Date()
  };
  mockProducts.push(product);
  res.status(201).json({ success: true, data: { ...product, isActive: true } });
});

router.put('/products/:id', authMw, adminMw, (req: Request, res: Response): void => {
  ensureData();
  const product = findProductById(req.params.id as string);
  if (!product) { res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' }); return; }
  const { name, description, price, stockQuantity, categoryId } = req.body;
  if (name) product.name = name;
  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = Number(price);
  if (stockQuantity !== undefined) product.stockQuantity = Number(stockQuantity);
  if (categoryId) product.categoryId = categoryId;
  res.json({ success: true, data: { ...product, isActive: true } });
});

router.delete('/products/:id', authMw, adminMw, (req: Request, res: Response): void => {
  ensureData();
  const idx = mockProducts.findIndex(p => p.id === req.params.id);
  if (idx === -1) { res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' }); return; }
  mockProducts.splice(idx, 1);
  res.json({ success: true, data: null });
});

// ── Admin Orders ──────────────────────────────────────────────────────────────

router.get('/admin/orders', authMw, adminMw, (req: Request, res: Response) => {
  ensureData();
  const allOrders: MockOrder[] = [];
  mockOrders.forEach(orders => allOrders.push(...orders));
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const total = allOrders.length;
  const items = allOrders.slice((page - 1) * limit, page * limit);
  res.json({ success: true, data: { items, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

router.put('/admin/orders/:id/status', authMw, adminMw, (req: Request, res: Response): void => {
  ensureData();
  const { status } = req.body;
  let found: MockOrder | undefined;
  mockOrders.forEach(orders => {
    const o = orders.find(o => o.id === req.params.id);
    if (o) { o.status = status; found = o; }
  });
  if (!found) { res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' }); return; }
  res.json({ success: true, data: found });
});

// ── Admin Users ───────────────────────────────────────────────────────────────

router.get('/admin/users', authMw, adminMw, (req: Request, res: Response) => {
  ensureData();
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const users = mockUsers.map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role, phone: u.phone, address: u.address, status: 'active', createdAt: u.createdAt }));
  const total = users.length;
  const items = users.slice((page - 1) * limit, page * limit);
  res.json({ success: true, data: { items, total, page, limit, totalPages: Math.ceil(total / limit) } });
});

// ── Admin Reports ─────────────────────────────────────────────────────────────

router.get('/admin/reports/summary', authMw, adminMw, (req: Request, res: Response) => {
  ensureData();
  const allOrders: MockOrder[] = [];
  mockOrders.forEach(orders => allOrders.push(...orders));
  const totalRevenue = allOrders.filter(o => o.status === 'completed').reduce((s, o) => s + o.totalAmount, 0);
  res.json({
    success: true,
    data: {
      totalRevenue,
      totalOrders: allOrders.length,
      totalProducts: mockProducts.length,
      totalUsers: mockUsers.length,
      pendingOrders: allOrders.filter(o => o.status === 'pending').length,
    }
  });
});

// ── Cart ──────────────────────────────────────────────────────────────────────

router.get('/cart', authMw, (req: Request, res: Response) => {
  ensureData();
  const userId = (req as any).user.userId;
  let cart = mockCarts.get(userId);
  if (!cart) { cart = { id: getNextCartId(), userId, items: [] }; mockCarts.set(userId, cart); }
  const items = cart.items.map(item => {
    const p = findProductById(item.productId);
    return { id: item.id, productId: item.productId, quantity: item.quantity, product: p ? { id: p.id, name: p.name, price: p.price, images: p.images, stockQuantity: p.stockQuantity } : null };
  });
  const total = items.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0);
  res.json({ success: true, data: { id: cart.id, items, total } });
});

router.post('/cart', authMw, (req: Request, res: Response): void => {
  ensureData();
  const userId = (req as any).user.userId;
  const { productId, quantity } = req.body;
  const product = findProductById(productId);
  if (!product) { res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' }); return; }
  let cart = mockCarts.get(userId);
  if (!cart) { cart = { id: getNextCartId(), userId, items: [] }; mockCarts.set(userId, cart); }
  const existing = cart.items.find(i => i.productId === productId);
  if (existing) { existing.quantity += quantity; } else { cart.items.push({ id: getNextCartItemId(), productId, quantity }); }
  res.json({ success: true, data: cart });
});

router.put('/cart/:productId', authMw, (req: Request, res: Response): void => {
  ensureData();
  const userId = (req as any).user.userId;
  const cart = mockCarts.get(userId);
  if (!cart) { res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' }); return; }
  const item = cart.items.find(i => i.productId === req.params.productId);
  if (!item) { res.status(404).json({ success: false, message: 'Sản phẩm không có trong giỏ' }); return; }
  const { quantity } = req.body;
  if (quantity <= 0) { cart.items = cart.items.filter(i => i.productId !== req.params.productId); }
  else { item.quantity = quantity; }
  res.json({ success: true, data: cart });
});

router.delete('/cart/:productId', authMw, (req: Request, res: Response): void => {
  ensureData();
  const userId = (req as any).user.userId;
  const cart = mockCarts.get(userId);
  if (!cart) { res.status(404).json({ success: false, message: 'Không tìm thấy giỏ hàng' }); return; }
  cart.items = cart.items.filter(i => i.productId !== req.params.productId);
  res.json({ success: true, data: cart });
});

router.delete('/cart', authMw, (req: Request, res: Response) => {
  ensureData();
  mockCarts.delete((req as any).user.userId);
  res.json({ success: true, message: 'Đã xóa giỏ hàng' });
});

// ── Orders ────────────────────────────────────────────────────────────────────

router.get('/orders', authMw, (req: Request, res: Response) => {
  ensureData();
  const orders = mockOrders.get((req as any).user.userId) || [];
  res.json({ success: true, data: orders });
});

router.get('/orders/:id', authMw, (req: Request, res: Response): void => {
  ensureData();
  const orders = mockOrders.get((req as any).user.userId) || [];
  const order = orders.find(o => o.id === req.params.id);
  if (!order) { res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' }); return; }
  res.json({ success: true, data: order });
});

router.post('/orders', authMw, (req: Request, res: Response): void => {
  ensureData();
  const userId = (req as any).user.userId;
  const { shippingAddress } = req.body;
  const cart = mockCarts.get(userId);
  if (!cart || cart.items.length === 0) { res.status(400).json({ success: false, message: 'Giỏ hàng trống' }); return; }
  const orderItems = cart.items.map(item => {
    const p = findProductById(item.productId);
    return { id: getNextOrderItemId(), productId: item.productId, productName: p?.name || 'Unknown', quantity: item.quantity, unitPrice: p?.price || 0 };
  });
  const totalAmount = orderItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const order: MockOrder = { id: getNextOrderId(), userId, items: orderItems, totalAmount, shippingAddress: shippingAddress || '', status: 'pending', createdAt: new Date(), updatedAt: new Date() };
  const userOrders = mockOrders.get(userId) || [];
  userOrders.push(order);
  mockOrders.set(userId, userOrders);
  cart.items = [];
  res.status(201).json({ success: true, data: order });
});

export default router;
export { router as mockRouter };
