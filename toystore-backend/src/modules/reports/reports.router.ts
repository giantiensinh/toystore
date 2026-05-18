import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.middleware';
import { adminMiddleware } from '../../middleware/admin.middleware';
import { reportsController } from './reports.controller';

const router = Router();

/**
 * All reports endpoints require authentication and admin role
 */

/**
 * GET /admin/reports/revenue
 * Get revenue by day for a date range
 * Query params: startDate, endDate (ISO format)
 */
router.get(
  '/revenue',
  authMiddleware,
  adminMiddleware,
  (req, res, next) => reportsController.getRevenue(req, res, next)
);

/**
 * GET /admin/reports/top-products
 * Get top 10 products by quantity sold
 * Query params: startDate, endDate (ISO format)
 */
router.get(
  '/top-products',
  authMiddleware,
  adminMiddleware,
  (req, res, next) => reportsController.getTopProducts(req, res, next)
);

/**
 * GET /admin/reports/summary
 * Get summary statistics
 * Query params: startDate, endDate (ISO format)
 */
router.get(
  '/summary',
  authMiddleware,
  adminMiddleware,
  (req, res, next) => reportsController.getSummary(req, res, next)
);

export default router;
