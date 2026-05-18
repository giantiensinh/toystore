import { Response } from 'express';

/**
 * Standard API response format
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data: T | null;
  message: string;
}

/**
 * Send success response
 * @param res - Express response object
 * @param data - Response data
 * @param message - Success message
 * @param statusCode - HTTP status code (default: 200)
 */
export const sendSuccess = <T = any>(
  res: Response,
  data: T,
  message: string = 'OK',
  statusCode: number = 200
): Response<ApiResponse<T>> => {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
  });
};

/**
 * Send error response
 * @param res - Express response object
 * @param statusCode - HTTP status code
 * @param message - Error message
 * @param data - Optional error data
 */
export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  data: any = null
): Response<ApiResponse> => {
  return res.status(statusCode).json({
    success: false,
    data,
    message,
  });
};
