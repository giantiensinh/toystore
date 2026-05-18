/**
 * Bug 8 Exploration Test — Auth Service Throws Plain Objects Instead of Error Instances
 *
 * Bug Condition: AuthService throws plain JavaScript objects like
 *   `throw { statusCode: 409, message: 'Email đã được sử dụng' }`
 * instead of proper Error instances. Express error middleware checks
 * `instanceof Error`, so plain objects may not be handled correctly,
 * potentially returning a generic 500 instead of the intended 4xx.
 *
 * EXPECTED: This test FAILS on unfixed code (confirms bug exists).
 *
 * Validates: Bug 8 — Requirements 1.1, 1.2
 */

import { AuthService } from './auth.service';

// Mock Prisma to control what the DB returns
jest.mock('../../config/database', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

// Mock bcrypt to avoid actual hashing in tests
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashed_password'),
  compare: jest.fn().mockResolvedValue(false),
}));

// Mock jwt
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn().mockReturnValue('mock.jwt.token'),
}));

import { prisma } from '../../config/database';

const mockPrisma = prisma as jest.Mocked<typeof prisma>;

describe('Bug 8 — Auth Service: Plain Object Errors', () => {
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = new AuthService();
  });

  it('register() with duplicate email should throw an Error instance, not a plain object', async () => {
    // Mock: user already exists in DB
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 1,
      email: 'existing@example.com',
      name: 'Existing User',
    });

    let thrownError: unknown;

    try {
      await authService.register({
        name: 'New User',
        email: 'existing@example.com',
        password: 'password123',
      });
    } catch (err) {
      thrownError = err;
    }

    // Verify something was thrown
    expect(thrownError).toBeDefined();

    // BUG 8: This assertion FAILS on unfixed code because a plain object is thrown,
    // not an Error instance.
    expect(thrownError instanceof Error).toBe(true);
  });

  it('register() error should have statusCode property', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 1,
      email: 'existing@example.com',
    });

    let thrownError: unknown;

    try {
      await authService.register({
        name: 'New User',
        email: 'existing@example.com',
        password: 'password123',
      });
    } catch (err) {
      thrownError = err;
    }

    expect(thrownError).toBeDefined();

    // The error should have a statusCode of 409 (Conflict)
    expect((thrownError as any).statusCode).toBe(409);
  });

  it('login() with non-existent user should throw an Error instance', async () => {
    // Mock: user not found
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    let thrownError: unknown;

    try {
      await authService.login({
        email: 'notfound@example.com',
        password: 'password123',
      });
    } catch (err) {
      thrownError = err;
    }

    expect(thrownError).toBeDefined();

    // BUG 8: This assertion FAILS on unfixed code
    expect(thrownError instanceof Error).toBe(true);
    expect((thrownError as any).statusCode).toBe(401);
  });

  it('login() with locked account should throw an Error instance with 403', async () => {
    const bcrypt = require('bcryptjs');
    bcrypt.compare.mockResolvedValue(true); // password is correct

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 2,
      email: 'locked@example.com',
      passwordHash: 'hashed',
      status: 'locked',
      name: 'Locked User',
      role: 'user',
    });

    let thrownError: unknown;

    try {
      await authService.login({
        email: 'locked@example.com',
        password: 'password123',
      });
    } catch (err) {
      thrownError = err;
    }

    expect(thrownError).toBeDefined();

    // BUG 8: This assertion FAILS on unfixed code
    expect(thrownError instanceof Error).toBe(true);
    expect((thrownError as any).statusCode).toBe(403);
  });
});
