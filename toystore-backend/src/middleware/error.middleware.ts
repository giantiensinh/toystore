import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';

/**
 * Custom error class with status code
 */
export class AppError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Global error handler middleware
 * Logs errors with timestamp, endpoint, method, and status code
 * Returns standardized error response
 */
export const errorHandler = (
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // Default to 500 Internal Server Error
  let statusCode = 500;
  let message = 'Internal Server Error';

  // If it's an AppError, use its status code and message
  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err.message) {
    message = err.message;
  }

  // Log error for 4xx and 5xx responses
  if (statusCode >= 400) {
    const timestamp = new Date().toISOString();
    const endpoint = req.path;
    const method = req.method;

    console.error(`[${timestamp}] ${method} ${endpoint} - ${statusCode} - ${message}`);

    // Log stack trace for 5xx errors in development
    if (statusCode >= 500 && process.env.NODE_ENV === 'development') {
      console.error('Stack trace:', err.stack);
    }
  }

  // Send error response
  sendError(res, statusCode, message);
};

/**
 * Async handler wrapper to catch errors in async route handlers
 * @param fn - Async route handler function
 */
export const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
