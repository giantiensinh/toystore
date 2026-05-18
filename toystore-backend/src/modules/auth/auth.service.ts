import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { AppError } from '../../middleware/error.middleware';

/**
 * Auth Service
 * Handles user authentication and profile management
 */

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface UpdateProfileData {
  name?: string;
  phone?: string;
  address?: string;
}

export interface ChangePasswordData {
  oldPassword: string;
  newPassword: string;
}

export class AuthService {
  /**
   * Register a new user
   * @param data - Registration data
   * @returns JWT token and user info
   */
  async register(data: RegisterData) {
    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new AppError('Email đã được sử dụng', 409);
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 10);

    // Create user
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        phone: data.phone,
        role: 'user',
        status: 'active',
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    // Generate JWT token
    const token = this.generateToken(user.id, user.email, user.role);

    return {
      token,
      user,
    };
  }

  /**
   * Login user
   * @param data - Login credentials
   * @returns JWT token and user info
   */
  async login(data: LoginData) {
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (!user) {
      throw new AppError('Email hoặc mật khẩu không đúng', 401);
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(data.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new AppError('Email hoặc mật khẩu không đúng', 401);
    }

    // Check if account is locked
    if (user.status === 'locked') {
      throw new AppError('Tài khoản của bạn đã bị khóa', 403);
    }

    // Generate JWT token
    const token = this.generateToken(user.id, user.email, user.role);

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        status: user.status,
        createdAt: user.createdAt,
      },
    };
  }

  /**
   * Get user profile
   * @param userId - User ID
   * @returns User profile
   */
  async getMe(userId: number) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError('Người dùng không tồn tại', 404);
    }

    return user;
  }

  /**
   * Update user profile
   * @param userId - User ID
   * @param data - Update data
   * @returns Updated user profile
   */
  async updateMe(userId: number, data: UpdateProfileData) {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.name && { name: data.name }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.address !== undefined && { address: data.address }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        status: true,
        createdAt: true,
      },
    });

    return user;
  }

  /**
   * Change user password
   * @param userId - User ID
   * @param data - Password change data
   */
  async changePassword(userId: number, data: ChangePasswordData) {
    // Get user with password hash
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new AppError('Người dùng không tồn tại', 404);
    }

    // Verify old password
    const isOldPasswordValid = await bcrypt.compare(data.oldPassword, user.passwordHash);

    if (!isOldPasswordValid) {
      throw new AppError('Mật khẩu hiện tại không đúng', 401);
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(data.newPassword, 10);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: newPasswordHash,
      },
    });

    return {
      message: 'Đổi mật khẩu thành công',
    };
  }

  /**
   * Generate JWT token
   * @param userId - User ID
   * @param email - User email
   * @param role - User role
   * @returns JWT token
   */
  private generateToken(userId: number, email: string, role: string): string {
    return jwt.sign(
      {
        userId,
        email,
        role,
      },
      env.JWT_SECRET,
      {
        expiresIn: env.JWT_EXPIRES_IN,
      } as jwt.SignOptions
    );
  }
}

export const authService = new AuthService();
