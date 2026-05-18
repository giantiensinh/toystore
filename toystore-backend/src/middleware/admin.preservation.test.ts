/**
 * Preservation Tests — Admin Middleware
 *
 * These tests confirm existing CORRECT behavior that must be preserved
 * after all bug fixes are applied.
 *
 * EXPECTED: All tests PASS on unfixed code.
 *
 * Validates: Bug 10 — Requirements 3.1, 3.2, 3.3
 */

import { Response, NextFunction } from 'express';
import { adminMiddleware } from './admin.middleware';
import { AuthRequest } from './auth.middleware';

// Helper to create a mock response
function createMockResponse() {
  const res: Partial<Response> = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return res as Response;
}

// Helper to create a mock next function
function createMockNext(): NextFunction {
  return jest.fn();
}

describe('Preservation — Admin Middleware: admin user proceeds (next() called)', () => {
  it('calls next() when user is authenticated with admin role', () => {
    const req = {
      user: { userId: 1, email: 'admin@example.com', role: 'admin' },
    } as AuthRequest;
    const res = createMockResponse();
    const next = createMockNext();

    adminMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
    expect(res.json).not.toHaveBeenCalled();
  });

  it('calls next() for any user with admin role regardless of userId', () => {
    const req = {
      user: { userId: 999, email: 'superadmin@example.com', role: 'admin' },
    } as AuthRequest;
    const res = createMockResponse();
    const next = createMockNext();

    adminMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe('Preservation — Admin Middleware: non-admin gets 403', () => {
  it('returns 403 when authenticated user has role "user"', () => {
    const req = {
      user: { userId: 2, email: 'user@example.com', role: 'user' },
    } as AuthRequest;
    const res = createMockResponse();
    const next = createMockNext();

    adminMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 403 when authenticated user has role "moderator"', () => {
    const req = {
      user: { userId: 3, email: 'mod@example.com', role: 'moderator' },
    } as AuthRequest;
    const res = createMockResponse();
    const next = createMockNext();

    adminMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('Preservation — Admin Middleware: unauthenticated gets 401', () => {
  it('returns 401 when req.user is undefined (no auth middleware ran)', () => {
    const req = { user: undefined } as AuthRequest;
    const res = createMockResponse();
    const next = createMockNext();

    adminMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when req.user is null', () => {
    const req = { user: null as any } as AuthRequest;
    const res = createMockResponse();
    const next = createMockNext();

    adminMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});
