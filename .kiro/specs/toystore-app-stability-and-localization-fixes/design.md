# ToyStore App Stability & Localization Fixes - Design Document

## Overview

This document outlines the technical design for fixing two critical issues in the ToyStore Mobile application:

1. **Network Connectivity Issues**: Mobile app cannot connect to backend when running on real devices, preventing user registration and API calls
2. **Backend Complexity**: Backend requires complex setup (PostgreSQL, Prisma, Docker) making it difficult for developers to get started

The fix approach involves:
- Making network configuration dynamic and robust with better error handling
- Adding a simplified mock backend mode that runs in-memory without external dependencies

## Glossary

- **Bug_Condition (C)**: The condition that triggers the network connection failure or backend setup complexity
- **Property (P)**: The desired behavior - successful API connections and simplified backend setup
- **Preservation**: Existing authentication flow, API functionality, and UI components that must remain unchanged
- **API_BASE_URL**: The base URL configuration in `toystore-mobile/src/api/client.ts`
- **Mock Mode**: A simplified backend implementation using in-memory data storage instead of PostgreSQL
- **JWT Token**: JSON Web Token used for authentication across the application

## Bug Details

### Bug Condition 1: Network Connection Failure

**Bug Condition Function:**
```
FUNCTION isNetworkBugCondition(request)
  INPUT: request of type HTTPRequest
  OUTPUT: boolean
  
  RETURN (
    request.target MATCHES "http://192.168.2.20:3000/api/v1/*" OR
    request.target MATCHES "http://10.0.49.66:3001/api/v1/*"
  ) AND (
    request.status = "timeout" OR
    request.status = "connection_refused" OR
    request.status = "network_error" OR
    request.error = "ECONNREFUSED" OR
    request.error = "ECONNABORTED"
  )
END FUNCTION
```

**Examples:**
- User presses "Đăng ký" button → Request to `/api/v1/auth/register` fails with "ECONNREFUSED" → Registration fails
- App starts on real Android device → Cannot reach backend at configured IP → All API calls fail
- Backend not running → Network error displayed but not actionable in Vietnamese

### Bug Condition 2: Backend Complexity

**Bug Condition Function:**
```
FUNCTION isBackendComplexityBugCondition(setup)
  INPUT: setup of type BackendSetup
  OUTPUT: boolean
  
  RETURN (
    setup.requiresDocker = true AND
    setup.requiresPostgreSQL = true AND
    setup.requiresPrisma = true AND
    setup.requiresMigrations = true AND
    setup.requiresSeedData = true
  )
END FUNCTION
```

**Examples:**
- New developer clones repo → Must install Docker, PostgreSQL, run migrations, seed data → Takes hours to setup
- Developer just wants to test mobile app → Must setup entire database infrastructure → High barrier to entry
- CI/CD pipeline → Must setup database container → Complex pipeline configuration

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- User login with valid credentials SHALL CONTINUE TO authenticate and return JWT token
- Authenticated requests SHALL CONTINUE TO include JWT token in Authorization header
- All existing API endpoints (products, cart, orders, categories) SHALL CONTINUE TO work with same response format
- Admin app functionality SHALL CONTINUE TO work without modification
- UI components and navigation SHALL CONTINUE TO function as before
- Logout functionality SHALL CONTINUE TO clear token and redirect to login

**Scope:**
All inputs that do NOT involve network configuration or backend setup SHALL be completely unaffected by this fix. This includes:
- All authenticated API operations after connection is established
- All UI interactions within the app
- All admin panel functionality

## Hypothesized Root Cause

### Network Connectivity Issues

1. **Hardcoded IP Address**: The API client uses a hardcoded IP (`10.0.49.66`) that may not match the developer's network configuration
   - The bug mentions `192.168.2.20:3000` but code shows `10.0.49.66:3001`
   - Different networks require different IP addresses

2. **Port Mismatch**: Backend runs on port 3001 (due to Ollama on 3000) but documentation may reference port 3000
   - Configuration inconsistency between documentation and actual code

3. **Missing Network Discovery**: No mechanism to auto-detect backend IP on local network
   - Developers must manually find and configure their IP

4. **Insufficient Error Handling**: Network errors show generic messages without actionable Vietnamese guidance
   - Users don't know how to troubleshoot connection issues

### Backend Complexity Issues

1. **Prerequisite Dependencies**: Backend requires PostgreSQL, Docker, Prisma CLI
   - Multiple technologies must be installed and configured
   - Each has its own setup and troubleshooting requirements

2. **Database Migrations**: Must run Prisma migrations before starting
   - Additional step that can fail and is hard to debug
   - Migration state can become inconsistent

3. **Seed Data Required**: Application needs initial data to function
   - Separate seed process must be run
   - No data means empty app experience

4. **No Alternative Mode**: No way to run backend without full database stack
   - All-or-nothing approach blocks quick testing

## Correctness Properties

Property 1: Bug Condition - Network Connection Success

_For any_ HTTP request from the mobile app to the backend where the network is properly configured (backend running, correct IP, same network), the fixed API client SHALL establish a successful connection and receive a valid response (2xx, 4xx, or 5xx status codes) within the timeout period.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4**

Property 2: Bug Condition - Backend Mock Mode

_For any_ developer who wants to run the backend for development or testing, the fixed backend SHALL provide a mock mode that:
- Does NOT require Docker, PostgreSQL, Prisma, or migrations
- Starts within 5 seconds using `npm run dev:mock`
- Provides all API endpoints with in-memory data storage
- Supports all CRUD operations for products, categories, cart, orders, users, and authentication

**Validates: Requirements 2.5, 2.6**

Property 3: Preservation - Authentication Flow

_For any_ login request with valid credentials, the fixed system SHALL continue to authenticate successfully and return a JWT token that can be used for subsequent authenticated requests.

**Validates: Requirements 3.1, 3.2**

Property 4: Preservation - API Functionality

_For any_ API request to endpoints (products, cart, orders, categories), the fixed backend SHALL continue to process requests and return responses in the same format as before, regardless of whether using real database or mock mode.

**Validates: Requirements 3.3, 3.4**

## Fix Implementation

### Changes Required

#### 1. Network Configuration Fix (toystore-mobile)

**File**: `toystore-mobile/src/api/client.ts`

**Changes:**

1.1 **Add Dynamic IP Detection**:
```typescript
// Add function to get local IP automatically
const getLocalIP = async (): Promise<string> => {
  // Use a fallback to common local network patterns
  // Could be enhanced with network interface enumeration
  return '10.0.49.66'; // Keep as fallback
};

// Add environment-based configuration
const getBackendConfig = () => {
  // Check for environment variable first
  const envIP = process.env.EXPO_PUBLIC_BACKEND_IP;
  const envPort = process.env.EXPO_PUBLIC_BACKEND_PORT || '3001';
  
  return {
    ip: envIP || LOCAL_IP,
    port: envPort
  };
};
```

1.2 **Improve Error Handling with Vietnamese Messages**:
```typescript
// Enhanced error messages in Vietnamese
const getVietnameseErrorMessage = (error: AxiosError): string => {
  if (error.code === 'ECONNABORTED') {
    return 'Kết nối quá chậm. Vui lòng kiểm tra mạng và thử lại.';
  }
  if (error.code === 'ECONNREFUSED') {
    return 'Không thể kết nối với server. Vui lòng:\n' +
      '1. Đảm bảo backend đang chạy (npm run dev)\n' +
      '2. Kiểm tra IP trong cài đặt app\n' +
      '3. Đảm bảo điện thoại và máy tính cùng mạng WiFi\n' +
      '4. Tắt firewall tạm thời để test';
  }
  if (error.code === 'ENOTFOUND') {
    return 'Không tìm thấy server. Vui lòng kiểm tra địa chỉ IP.';
  }
  if (!navigator.onLine) {
    return 'Không có kết nối internet. Vui lòng bật WiFi hoặc dữ liệu di động.';
  }
  return 'Đã xảy ra lỗi kết nối. Vui lòng thử lại sau.';
};
```

1.3 **Add Connection Status Check**:
```typescript
// Add health check function
const checkBackendConnection = async (): Promise<boolean> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/health`, { 
      timeout: 5000 
    });
    return response.status === 200;
  } catch {
    return false;
  }
};
```

1.4 **Add Config Screen or Settings**:
- Create a settings screen or modal where users can configure backend IP
- Store the IP in AsyncStorage for persistence
- Add a "Test Connection" button to verify connectivity

#### 2. Backend Mock Mode (toystore-backend)

**File**: `toystore-backend/src/server.ts` (modify)
**New File**: `toystore-backend/src/mock-data.ts`
**New File**: `toystore-backend/src/modes/mock-mode.ts`

**Changes:**

2.1 **Add Mock Data Store**:
```typescript
// toystore-backend/src/mock-data.ts
export interface MockUser {
  id: string;
  email: string;
  password: string; // hashed
  name: string;
  role: 'user' | 'admin';
  createdAt: Date;
}

export interface MockProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  categoryId: string;
  imageUrl: string;
  stock: number;
  createdAt: Date;
}

export interface MockCategory {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
}

// In-memory data stores
export const mockUsers: MockUser[] = [];
export const mockProducts: MockProduct[] = [];
export const mockCategories: MockCategory[] = [];
export const mockCarts: Map<string, any> = new Map();
export const mockOrders: Map<string, any> = new Map();

// Initialize with seed data
export const initializeMockData = () => {
  // Add default admin user
  mockUsers.push({
    id: '1',
    email: 'admin@toystore.com',
    password: '$2a$10$xGJ9Q7K5X8J9K5X8J9K5XO', // 'admin123'
    name: 'Admin',
    role: 'admin',
    createdAt: new Date()
  });
  
  // Add sample categories
  mockCategories.push(
    { id: '1', name: 'Đồ chơi', description: 'Các loại đồ chơi', imageUrl: '' },
    { id: '2', name: 'Sách', description: 'Sách thiếu nhi', imageUrl: '' },
    { id: '3', name: 'Văn phòng phẩm', description: 'Bút, vở, giấy', imageUrl: '' }
  );
  
  // Add sample products
  mockProducts.push(
    { id: '1', name: 'Xe hơi điều khiển', description: 'Xe hơi RC', price: 299000, categoryId: '1', imageUrl: '', stock: 10, createdAt: new Date() },
    { id: '2', name: 'Búp bê', description: 'Búp bê xinh xắn', price: 199000, categoryId: '1', imageUrl: '', stock: 15, createdAt: new Date() },
    { id: '3', name: 'Truyện cổ tích', description: 'Truyện cổ tích Việt Nam', price: 49000, categoryId: '2', imageUrl: '', stock: 20, createdAt: new Date() }
  );
};
```

2.2 **Create Mock Mode Router**:
```typescript
// toystore-backend/src/modes/mock-mode.ts
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { mockUsers, mockProducts, mockCategories, mockCarts, mockOrders, initializeMockData } from '../mock-data';

const router = Router();
const JWT_SECRET = 'mock-secret-key-for-development';

// Initialize data on first request
let dataInitialized = false;
const ensureData = () => {
  if (!dataInitialized) {
    initializeMockData();
    dataInitialized = true;
  }
};

// Auth endpoints
router.post('/auth/register', async (req: Request, res: Response) => {
  ensureData();
  const { email, password, name } = req.body;
  
  if (mockUsers.find(u => u.email === email)) {
    return res.status(400).json({ success: false, message: 'Email already exists' });
  }
  
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = {
    id: String(mockUsers.length + 1),
    email,
    password: hashedPassword,
    name,
    role: 'user' as const,
    createdAt: new Date()
  };
  
  mockUsers.push(newUser);
  
  const token = jwt.sign({ userId: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });
  
  res.status(201).json({
    success: true,
    data: { user: { id: newUser.id, email: newUser.email, name: newUser.name, role: newUser.role }, token }
  });
});

router.post('/auth/login', async (req: Request, res: Response) => {
  ensureData();
  const { email, password } = req.body;
  
  const user = mockUsers.find(u => u.email === email);
  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
  
  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
  
  const token = jwt.sign({ userId: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  
  res.json({
    success: true,
    data: { user: { id: user.id, email: user.email, name: user.name, role: user.role }, token }
  });
});

// Products endpoints
router.get('/products', (req: Request, res: Response) => {
  ensureData();
  res.json({ success: true, data: mockProducts });
});

router.get('/products/:id', (req: Request, res: Response) => {
  ensureData();
  const product = mockProducts.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }
  res.json({ success: true, data: product });
});

// Categories endpoints
router.get('/categories', (req: Request, res: Response) => {
  ensureData();
  res.json({ success: true, data: mockCategories });
});

// Cart endpoints
router.get('/cart/:userId', (req: Request, res: Response) => {
  ensureData();
  const cart = mockCarts.get(req.params.userId) || { items: [] };
  res.json({ success: true, data: cart });
});

router.post('/cart/:userId', (req: Request, res: Response) => {
  ensureData();
  const { productId, quantity } = req.body;
  let cart = mockCarts.get(req.params.userId);
  
  if (!cart) {
    cart = { items: [] };
  }
  
  const existingItem = cart.items.find((i: any) => i.productId === productId);
  if (existingItem) {
    existingItem.quantity += quantity;
  } else {
    cart.items.push({ productId, quantity });
  }
  
  mockCarts.set(req.params.userId, cart);
  res.json({ success: true, data: cart });
});

// ... additional endpoints as needed

export default router;
```

2.3 **Modify Server to Support Mock Mode**:
```typescript
// toystore-backend/src/server.ts additions
import { mockRouter } from './modes/mock-mode';

const MOCK_MODE = process.env.MOCK_MODE === 'true' || process.argv.includes('--mock');

app.use('/api/v1', MOCK_MODE ? mockRouter : realRouter);

// Or use a separate route
if (MOCK_MODE) {
  app.use('/api/v1', mockRouter);
}
```

2.4 **Add npm Scripts**:
```json
// toystore-backend/package.json additions
{
  "scripts": {
    "dev": "ts-node src/server.ts",
    "dev:mock": "MOCK_MODE=true ts-node src/server.ts",
    "start:mock": "MOCK_MODE=true node dist/server.js"
  }
}
```

2.5 **Update Documentation**:
- Add README section explaining mock mode
- Provide quick start guide with mock mode
- Document differences between mock and real mode

## Testing Strategy

### Validation Approach

The testing strategy follows a two-phase approach: first, surface counterexamples that demonstrate the bug on unfixed code, then verify the fix works correctly and preserves existing behavior.

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm or refute the root cause analysis.

**Test Plan for Network Issues:**
1. Test registration with backend not running → Should fail with clear error
2. Test from different network IP → Should fail if IP incorrect
3. Test with wrong port → Should fail with connection refused

**Test Plan for Backend Complexity:**
1. Attempt fresh backend setup without Docker → Should fail
2. Attempt backend start without migrations → Should fail
3. Time full setup process → Document complexity

**Expected Counterexamples:**
- Network: ECONNREFUSED, ECONNABORTED errors
- Backend: Prisma errors, PostgreSQL connection errors, migration failures

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Network Fix Verification:**
```
FOR ALL networkConfig WHERE isValidNetworkConfig(networkConfig) DO
  result ← testConnection(networkConfig)
  ASSERT result.connected = true OR result.errorMessage IS Vietnamese
END FOR
```

**Mock Mode Verification:**
```
FOR ALL mockModeRequest WHERE mockModeEnabled = true DO
  result ← startBackend(mockMode)
  ASSERT result.startupTime < 5000ms AND result.allEndpointsWorking = true
END FOR
```

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function.

**Test Plan:**
1. Test login with valid credentials → Should return JWT token
2. Test authenticated API calls → Should work with token
3. Test admin functionality → Should continue to work

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

### Unit Tests

**Network Configuration:**
- Test IP detection function with various network configurations
- Test error message generation for each error type
- Test connection timeout handling

**Mock Backend:**
- Test mock user registration
- Test mock user login
- Test mock product listing
- Test mock cart operations

### Property-Based Tests

**Network:**
- Generate random valid IP addresses and test connection
- Generate random error codes and verify error messages

**Mock Mode:**
- Generate random API requests and verify correct responses
- Generate random user data and verify registration works

### Integration Tests

**Network:**
- Full registration flow from mobile app to backend
- Full login flow and token usage
- API calls with authenticated token

**Mock Mode:**
- Start backend in mock mode and verify all endpoints respond
- Test data persistence within single session
- Test admin vs user role differences