import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth.middleware';
import { reportsService } from './reports.service';
import { sendSuccess, sendError } from '../../utils/response';

/**
 * Normalize a date string to the start of that calendar day in UTC.
 * Handles both YYYY-MM-DD and ISO 8601 formats.
 */
function normalizeStartDate(dateStr: string): Date {
  const datePart = dateStr.split('T')[0]; // extract YYYY-MM-DD
  return new Date(`${datePart}T00:00:00.000Z`);
}

/**
 * Normalize a date string to the end of that calendar day in UTC (23:59:59.999Z).
 * This ensures all orders created on that day are included regardless of server timezone.
 * Handles both YYYY-MM-DD and ISO 8601 formats.
 */
function normalizeEndDate(dateStr: string): Date {
  const datePart = dateStr.split('T')[0]; // extract YYYY-MM-DD
  return new Date(`${datePart}T23:59:59.999Z`);
}

export class ReportsController {
  /**
   * Get revenue by day for a date range
   * Query params: startDate, endDate (ISO format)
   */
  async getRevenue(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate } = req.query;

      // Validate date parameters
      if (!startDate || !endDate) {
        sendError(res, 400, 'startDate and endDate query parameters are required');
        return;
      }

      // Validate date format
      const startCheck = new Date(startDate as string);
      const endCheck = new Date(endDate as string);
      if (isNaN(startCheck.getTime()) || isNaN(endCheck.getTime())) {
        sendError(res, 400, 'Invalid date format. Use ISO format (YYYY-MM-DD or ISO 8601)');
        return;
      }

      // Normalize to UTC day boundaries
      const start = normalizeStartDate(startDate as string);
      const end = normalizeEndDate(endDate as string);

      const revenue = await reportsService.getRevenue(start, end);

      sendSuccess(res, revenue, 'Revenue data retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get top 10 products by quantity sold
   * Query params: startDate, endDate (ISO format)
   */
  async getTopProducts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate } = req.query;

      // Validate date parameters
      if (!startDate || !endDate) {
        sendError(res, 400, 'startDate and endDate query parameters are required');
        return;
      }

      // Validate date format
      const startCheck = new Date(startDate as string);
      const endCheck = new Date(endDate as string);
      if (isNaN(startCheck.getTime()) || isNaN(endCheck.getTime())) {
        sendError(res, 400, 'Invalid date format. Use ISO format (YYYY-MM-DD or ISO 8601)');
        return;
      }

      // Normalize to UTC day boundaries
      const start = normalizeStartDate(startDate as string);
      const end = normalizeEndDate(endDate as string);

      const topProducts = await reportsService.getTopProducts(start, end);

      sendSuccess(res, topProducts, 'Top products retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  /**
   * Get summary statistics
   * Query params: startDate, endDate (ISO format)
   */
  async getSummary(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate } = req.query;

      // Validate date parameters
      if (!startDate || !endDate) {
        sendError(res, 400, 'startDate and endDate query parameters are required');
        return;
      }

      // Validate date format
      const startCheck = new Date(startDate as string);
      const endCheck = new Date(endDate as string);
      if (isNaN(startCheck.getTime()) || isNaN(endCheck.getTime())) {
        sendError(res, 400, 'Invalid date format. Use ISO format (YYYY-MM-DD or ISO 8601)');
        return;
      }

      // Normalize to UTC day boundaries
      const start = normalizeStartDate(startDate as string);
      const end = normalizeEndDate(endDate as string);

      const summary = await reportsService.getSummary(start, end);

      sendSuccess(res, summary, 'Summary retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const reportsController = new ReportsController();
