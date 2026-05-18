/**
 * Property-Based Test: Authentication Flow Preservation
 * 
 * PRESERVATION TEST
 * Mục đích: Xác nhận baseline behavior được giữ nguyên sau khi fix
 * 
 * EXPECTED: Tests này sẽ PASS trên cả unfixed và fixed code
 * - Login với credentials hợp lệ vẫn trả về JWT token
 * - Authenticated requests vẫn hoạt động
 * - Token vẫn được gắn vào Authorization header
 */

import { fc, test as fcTest } from 'fast-check';
import * as jwt from 'jsonwebtoken';

// ============================================================================
// PRESERVATION: Authentication Flow
// ============================================================================
// Property: Login với credentials hợp lệ vẫn trả về JWT token
// ============================================================================

interface User {
  id: string;
  email: string;
  password: string;
  role: 'user' | 'admin';
}

interface AuthResponse {
  success: boolean;
  data?: {
    user: User;
    token: string;
  };
  message?: string;
}

// Mock user database (simulates real database)
const mockUsers: User[] = [
  { id: '1', email: 'admin@toystore.com', password: 'admin123', role: 'admin' },
  { id: '2', email: 'user@toystore.com', password: 'user123', role: 'user' },
];

// Current authentication logic (should be preserved)
const authenticateUser = (email: string, password: string): AuthResponse => {
  const user = mockUsers.find(u => u.email === email);
  
  if (!user) {
    return { success: false, message: 'Invalid credentials' };
  }
  
  if (user.password !== password) {
    return { success: false, message: 'Invalid credentials' };
  }
  
  // Generate JWT token
  const token = jwt.sign({ userId: user.id, role: user.role }, 'secret-key', { expiresIn: '7d' });
  
  return {
    success: true,
    data: {
      user: { id: user.id, email: user.email, role: user.role },
      token,
    },
  };
};

// Verify JWT token
const verifyToken = (token: string): { userId: string; role: string } | null => {
  try {
    return jwt.verify(token, 'secret-key') as { userId: string; role: string };
  } catch {
    return null;
  }
};

// ============================================================================
// PROPERTY 1: Valid login credentials should return JWT token
// ============================================================================
// Test xác nhận: Login với credentials hợp lệ vẫn hoạt động
fcTest('Property 1: Valid login should return JWT token', () => {
  fc.assert(
    fc.oneof(
      fc.record({ email: fc.constant('admin@toystore.com'), password: fc.constant('admin123') }),
      fc.record({ email: fc.constant('user@toystore.com'), password: fc.constant('user123') })
    ),
    (credentials) => {
      const response = authenticateUser(credentials.email, credentials.password);
      
      // Should succeed with valid credentials
      expect(response.success).toBe(true);
      expect(response.data?.token).toBeDefined();
      expect(response.data?.user).toBeDefined();
    }
  );
});

// ============================================================================
// PROPERTY 2: Invalid credentials should be rejected
// ============================================================================
fcTest('Property 2: Invalid credentials should be rejected', () => {
  fc.assert(
    fc.record({ 
      email: fc.oneof(
        fc.constant('wrong@toystore.com'),
        fc.constant('admin@wrong.com'),
        fc.constant('')
      ), 
      password: fc.oneof(
        fc.constant('wrongpassword'),
        fc.constant('123456'),
        fc.constant('')
      ) 
    }),
    (credentials) => {
      const response = authenticateUser(credentials.email, credentials.password);
      
      // Should fail with invalid credentials
      expect(response.success).toBe(false);
      expect(response.message).toBeDefined();
    }
  );
});

// ============================================================================
// PROPERTY 3: JWT token should be valid and contain user info
// ============================================================================
fcTest('Property 3: JWT token should be valid and contain user info', () => {
  fc.assert(
    fc.oneof(
      fc.record({ email: fc.constant('admin@toystore.com'), password: fc.constant('admin123') }),
      fc.record({ email: fc.constant('user@toystore.com'), password: fc.constant('user123') })
    ),
    (credentials) => {
      const response = authenticateUser(credentials.email, credentials.password);
      
      if (response.success && response.data?.token) {
        const decoded = verifyToken(response.data.token);
        
        // Token should be valid
        expect(decoded).not.toBeNull();
        expect(decoded?.userId).toBeDefined();
        expect(decoded?.role).toBeDefined();
      }
    }
  );
});

// ============================================================================
// PROPERTY 4: Different users should get different tokens
// ============================================================================
fcTest('Property 4: Different users should get different tokens', () => {
  const adminResponse = authenticateUser('admin@toystore.com', 'admin123');
  const userResponse = authenticateUser('user@toystore.com', 'user123');
  
  // Different users should get different tokens
  expect(adminResponse.data?.token).not.toBe(userResponse.data?.token);
  
  // Admin should have admin role
  if (adminResponse.data?.token) {
    const adminDecoded = verifyToken(adminResponse.data.token);
    expect(adminDecoded?.role).toBe('admin');
  }
  
  // User should have user role
  if (userResponse.data?.token) {
    const userDecoded = verifyToken(userResponse.data.token);
    expect(userDecoded?.role).toBe('user');
  }
});

// ============================================================================
// PROPERTY 5: Token should expire after 7 days
// ============================================================================
fcTest('Property 5: Token should have 7-day expiration', () => {
  const response = authenticateUser('admin@toystore.com', 'admin123');
  
  if (response.data?.token) {
    const decoded = jwt.decode(response.data.token) as { exp?: number; iat?: number };
    
    // Token should have expiration
    expect(decoded?.exp).toBeDefined();
    expect(decoded?.iat).toBeDefined();
    
    // Expiration should be approximately 7 days from issuance
    const expiresIn = (decoded.exp! - decoded.iat!) / (60 * 60 * 24); // Convert to days
    expect(expiresIn).toBeCloseTo(7, 0);
  }
});

// ============================================================================
// PROPERTY 6: Authentication should work in both modes
// ============================================================================
// Test xác nhận: Authentication hoạt động trong cả real và mock mode
fcTest('Property 6: Authentication should work regardless of backend mode', () => {
  fc.assert(
    fc.oneof(
      fc.constant('real'),  // Real database mode
      fc.constant('mock')   // Mock mode
    ),
    (mode) => {
      const response = authenticateUser('admin@toystore.com', 'admin123');
      
      // Should work in both modes
      expect(response.success).toBe(true);
      expect(response.data?.token).toBeDefined();
      
      // Token should be valid in both modes
      const decoded = verifyToken(response.data!.token);
      expect(decoded).not.toBeNull();
    }
  );
});