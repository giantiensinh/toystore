import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler } from './middleware/error.middleware';
import authRouter from './modules/auth/auth.router';
import categoriesRouter from './modules/categories/categories.router';
import productsRouter from './modules/products/products.router';
import adminProductsRouter from './modules/products/admin-products.router';
import cartRouter from './modules/cart/cart.router';
import ordersRouter from './modules/orders/orders.router';
import adminOrdersRouter from './modules/orders/admin-orders.router';
import paymentRouter from './modules/payment/payment.router';
import reportsRouter from './modules/reports/reports.router';
import usersRouter from './modules/users/users.router';
import wishlistRouter from './modules/wishlist/wishlist.router';
import reviewsRouter from './modules/reviews/reviews.router';
import mockRouter from './modes/mock-mode';

// Check if running in mock mode
const MOCK_MODE = process.env.MOCK_MODE === 'true' || process.argv.includes('--mock');

// Initialize Express app
const app: Application = express();

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from uploads directory
app.use('/uploads', express.static('uploads'));

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
      mode: MOCK_MODE ? 'mock' : 'production',
    },
    message: MOCK_MODE ? 'ToyStore API (Mock Mode)' : 'ToyStore API is running',
  });
});

// Mock mode routes - use instead of real routes when MOCK_MODE=true
if (MOCK_MODE) {
  console.log('🔧 Running in MOCK MODE - Using in-memory data store');
  app.use('/api/v1', mockRouter);
} else {

// API routes
app.use('/api/v1/auth', authRouter);
app.use('/api/v1/categories', categoriesRouter);
app.use('/api/v1/products', productsRouter);
app.use('/api/v1/admin/products', adminProductsRouter);
app.use('/api/v1/cart', cartRouter);
app.use('/api/v1/orders', ordersRouter);
app.use('/api/v1/admin/orders', adminOrdersRouter);
app.use('/api/v1/payment', paymentRouter);
app.use('/api/v1/admin/reports', reportsRouter);
app.use('/api/v1/admin/users', usersRouter);
app.use('/api/v1/wishlist', wishlistRouter);
app.use('/api/v1/products/:productId/reviews', reviewsRouter);
} // End of MOCK_MODE conditional

// API info endpoint
app.get('/api/v1', (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      version: '1.0.0',
      endpoints: {
        auth: '/api/v1/auth',
        categories: '/api/v1/categories',
        products: '/api/v1/products',
        cart: '/api/v1/cart',
        orders: '/api/v1/orders',
        payment: '/api/v1/payment',
        admin: '/api/v1/admin',
      },
    },
    message: 'ToyStore API v1',
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    data: null,
    message: `Route ${req.method} ${req.path} not found`,
  });
});

// Global error handler (must be last)
app.use(errorHandler);

export default app;
