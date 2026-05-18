/**
 * Preservation Tests — Auth Module
 *
 * These tests confirm existing CORRECT behavior that must be preserved
 * after all bug fixes are applied.
 *
 * EXPECTED: All tests PASS on unfixed code.
 *
 * Validates: Bug 8 — Requirements 3.1, 3.2, 3.3
 */

import { AuthService } from './auth.service';

// Mock Prisma
jest.mock('../../config/database', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  },
}));

// Mock bcrypt
jest.mock('bcryptjs', () => ({
  hash: jest.fn().mockResolvedValue('hashed_password_123'),
  compare: jest.fn(),
}));

// Mock jwt
jest.mock('jsonwebtoken', () => ({
  sign: jest.fn().mockReturnValue('mock.jwt.token.abc'),
}));

import { prisma } from '../../config/database';
import bcrypt from 'bcryptjs';

const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockBcrypt = bcrypt as jest.Mocked<typeof bcrypt>;

describe('Preservation — Auth: valid register with unique email creates account and returns JWT', () => {
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = new AuthService();
  });

  it('register() with unique email creates user and returns token + user info', async () => {
    // No existing user
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    const createdUser = {
      id: 1,
      name: 'Alice',
      email: 'alice@example.com',
      phone: null,
      address: null,
      role: 'user',
      status: 'active',
      createdAt: new Date('2024-01-01'),
    };

    (mockPrisma.user.create as jest.Mock).mockResolvedValue(createdUser);

    const result = await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'securepassword',
    });

    // Should return a token
    expect(result.token).toBeDefined();
    expect(typeof result.token).toBe('string');
    expect(result.token.length).toBeGreaterThan(0);

    // Should return user info
    expect(result.user).toBeDefined();
    expect(result.user.email).toBe('alice@example.com');
    expect(result.user.name).toBe('Alice');
    expect(result.user.role).toBe('user');

    // Password should be hashed
    expect(mockBcrypt.hash).toHaveBeenCalledWith('securepassword', 10);

    // User should be created in DB
    expect(mockPrisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'alice@example.com',
          name: 'Alice',
          role: 'user',
          status: 'active',
        }),
      })
    );
  });

  it('register() does not expose passwordHash in the returned user object', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    const createdUser = {
      id: 2,
      name: 'Bob',
      email: 'bob@example.com',
      phone: null,
      address: null,
      role: 'user',
      status: 'active',
      createdAt: new Date('2024-01-02'),
    };

    (mockPrisma.user.create as jest.Mock).mockResolvedValue(createdUser);

    const result = await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password456',
    });

    // passwordHash should not be in the response
    expect((result.user as any).passwordHash).toBeUndefined();
  });
});

describe('Preservation — Auth: valid login with correct credentials returns JWT and user info', () => {
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = new AuthService();
  });

  it('login() with correct credentials returns token and user info', async () => {
    const mockUser = {
      id: 10,
      name: 'Carol',
      email: 'carol@example.com',
      passwordHash: 'hashed_password_123',
      phone: '0901234567',
      address: '123 Main St',
      role: 'user',
      status: 'active',
      createdAt: new Date('2024-01-05'),
    };

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
    (mockBcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await authService.login({
      email: 'carol@example.com',
      password: 'correctpassword',
    });

    // Should return a token
    expect(result.token).toBeDefined();
    expect(typeof result.token).toBe('string');

    // Should return user info
    expect(result.user).toBeDefined();
    expect(result.user.id).toBe(10);
    expect(result.user.email).toBe('carol@example.com');
    expect(result.user.name).toBe('Carol');
    expect(result.user.role).toBe('user');
    expect(result.user.status).toBe('active');
  });

  it('login() does not expose passwordHash in the returned user object', async () => {
    const mockUser = {
      id: 11,
      name: 'Dave',
      email: 'dave@example.com',
      passwordHash: 'hashed_password_xyz',
      phone: null,
      address: null,
      role: 'user',
      status: 'active',
      createdAt: new Date('2024-01-06'),
    };

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
    (mockBcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await authService.login({
      email: 'dave@example.com',
      password: 'correctpassword',
    });

    expect((result.user as any).passwordHash).toBeUndefined();
  });

  it('login() throws when password is incorrect', async () => {
    const mockUser = {
      id: 12,
      name: 'Eve',
      email: 'eve@example.com',
      passwordHash: 'hashed_password',
      phone: null,
      address: null,
      role: 'user',
      status: 'active',
      createdAt: new Date(),
    };

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
    (mockBcrypt.compare as jest.Mock).mockResolvedValue(false); // wrong password

    await expect(
      authService.login({ email: 'eve@example.com', password: 'wrongpassword' })
    ).rejects.toBeDefined();
  });

  it('login() throws when user does not exist', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      authService.login({ email: 'nobody@example.com', password: 'password' })
    ).rejects.toBeDefined();
  });
});
