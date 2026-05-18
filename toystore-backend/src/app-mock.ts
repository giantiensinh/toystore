/**
 * Mock App - Express app without Prisma/PostgreSQL
 * Dùng khi MOCK_MODE=true
 */
import 'dotenv/config';
import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { errorHandler } from './middleware/error.middleware';
import mockRouter from './modes/mock-mode';

const app: Application = express();

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

console.log('🔧 Running in MOCK MODE - Using in-memory data store (no PostgreSQL needed)');

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', mode: 'mock', timestamp: new Date().toISOString() });
});

app.use('/api/v1', mockRouter);

app.get('/api/v1', (_req: Request, res: Response) => {
  res.json({ success: true, data: { version: '1.0.0', mode: 'mock' }, message: 'ToyStore API v1 (Mock Mode)' });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, data: null, message: 'Route not found' });
});

app.use(errorHandler);

export default app;
