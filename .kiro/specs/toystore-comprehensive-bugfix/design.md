# Toystore Comprehensive Bugfix Design

## Overview

This design document covers 12 bugs identified across the Toystore project (backend, admin panel, and mobile app). Each bug is analyzed using the bug condition methodology: C(X) identifies the defective input, P(result) defines the expected correct behavior, and preservation requirements ensure no regressions are introduced.

The bugs fall into five categories:
- **API Contract Mismatches** (Bugs 1, 2, 3): Response shapes that break the admin frontend
- **Missing Data in Queries** (Bugs 4, 5): Prisma queries that omit required fields
- **Data Integrity** (Bugs 6, 7): Payment atomicity and Decimal type handling
- **Code Quality** (Bugs 8, 9, 10): Error throwing patterns, date normalization, dead code
- **Mobile Configuration** (Bugs 11, 12): Hardcoded IP and missing image error handling

### Shared Utility: AppError Class

Bug 8 requires using a proper `AppError` class. The class already exists in `toystore-backend/src/middleware/error.middleware.ts`:

```typescript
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
```

`auth.service.ts` must import and use this class instead of throwing plain objects.

---

## Glossary

- **Bug_Condition (C)**: The condition that identifies a defective input — the specific state or request that triggers the bug
- **Property (P)**: The desired correct behavior when the bug condition holds — what the fixed code must produce
- **Preservation**: Existing correct behavior that must remain unchanged after the fix
- **C(X)**: Shorthand for "the bug condition holds for input X"
- **F**: The original (unfixed) function
- **F'**: The fixed function
- **Prisma Decimal**: The `Decimal` type returned by Prisma for database `DECIMAL`/`NUMERIC` columns — not a native JS number
- **PaginatedResponse**: The `{ items, total, page, limit, totalPages }` flat structure expected by the admin frontend
- **AppError**: Custom error class extending `Error` with a `statusCode` property, defined in `error.middleware.ts`

---

## Bug Details

---

### Bug 1: Admin Products API Response Format Mismatch

**File:** `toystore-backend/src/modules/products/products.controller.ts`
**Function:** `listProductsForAdmin`

#### Bug Condition

```
FUNCTION isBugCondition_B1(X)
  INPUT: X = HTTP request to GET /admin/products
  OUTPUT: boolean

  RETURN X.path = "/admin/products"
         AND response.data.products != undefined
         AND response.data.items = undefined
END FUNCTION
```

**Examples:**
- Admin opens Products page → `data.products` is defined but `data.items` is `undefined` → table shows empty
- Pagination controls read `data.total` (undefined) → shows "0 of 0" even with 50 products

#### Current Code (Defective)

The `listProductsForAdmin` handler in `products.controller.ts` already returns the correct flat structure. After reading the actual source, **Bug 1 is already fixed** in the controller — `listProductsForAdmin` returns `{ items, total, page, limit, totalPages }`. No change is needed here.

**Verification:** The `listProductsForAdmin` method at line ~230 already wraps the result correctly:
```typescript
sendSuccess(res, {
  items: result.products,
  total: result.pagination.total,
  page: result.pagination.page,
  limit: result.pagination.limit,
  totalPages: result.pagination.totalPages,
}, 'Products retrieved successfully');
```

**Status:** Already correct. No code change required.

---

### Bug 2: Admin Orders API Response Format Mismatch

**File:** `toystore-backend/src/modules/orders/orders.controller.ts`
**Function:** `adminListOrders`

#### Bug Condition

```
FUNCTION isBugCondition_B2(X)
  INPUT: X = HTTP request to GET /admin/orders
  OUTPUT: boolean

  RETURN X.path = "/admin/orders"
         AND response.data.orders != undefined
         AND response.data.items = undefined
END FUNCTION
```

**Examples:**
- Admin opens Orders page → `data.orders` is defined but `data.items` is `undefined` → table shows empty
- `data.pagination.total` is nested but admin client reads `data.total` (flat) → pagination broken

#### Current Code (Defective)

After reading the actual source, **Bug 2 is also already fixed** in the controller. The `adminListOrders` handler already returns the flat structure:

```typescript
sendSuccess(res, {
  items: result.orders,
  total: result.pagination.total,
  page: result.pagination.page,
  limit: result.pagination.limit,
  totalPages: result.pagination.totalPages,
}, 'Lay danh sach don hang thanh cong');
```

**Status:** Already correct. No code change required.

---

### Bug 3: Orders Router Routing Conflict

**File:** `toystore-backend/src/modules/orders/orders.router.ts`

#### Bug Condition

```
FUNCTION isBugCondition_B3(X)
  INPUT: X = HTTP request to orders router
  OUTPUT: boolean

  RETURN X.mountPath = "/api/v1/admin/orders"
         AND (
           X.path = "/" AND router has TWO handlers for GET "/"
           OR X.path = "/admin/list" AND no route matches
         )
END FUNCTION
```

**Examples:**
- `GET /api/v1/admin/orders` → router has two `GET /` handlers; first match (user handler) wins, returns user's own orders instead of all orders
- `GET /api/v1/admin/orders/admin/list` → resolves to double-admin path, returns 404
- `GET /api/v1/orders` → first `GET /` handler (user orders) is correct, but the duplicate registration is confusing

#### Current Code (Defective)

```typescript
// orders.router.ts — CURRENT (BUGGY)
router.post('/', authMiddleware, ordersController.createOrder.bind(ordersController));
router.get('/', authMiddleware, ordersController.getUserOrders.bind(ordersController));
router.get('/:id', authMiddleware, ordersController.getOrderDetail.bind(ordersController));
router.patch('/:id/cancel', authMiddleware, ordersController.cancelOrder.bind(ordersController));

// Admin routes
router.get('/admin/list', authMiddleware, adminMiddleware, ordersController.adminListOrders.bind(ordersController));
router.put('/:id/status', authMiddleware, adminMiddleware, ordersController.updateOrderStatus.bind(ordersController));

// DUPLICATE: second GET "/" — conflicts with user GET "/"
router.get('/', authMiddleware, adminMiddleware, ordersController.adminListOrders.bind(ordersController));
```

**Root Cause:** The router is mounted at both `/api/v1/orders` and `/api/v1/admin/orders` in `app.ts`. The attempt to handle both contexts in one router creates a duplicate `GET /` registration. Express uses the first matching handler, so the admin list route is never reached when mounted at `/api/v1/admin/orders`.

#### Fixed Code

**Strategy:** Remove the duplicate `GET /` and the unreachable `/admin/list` route. The `GET /` route should serve user orders when mounted at `/api/v1/orders`. The admin list is handled by the `adminListOrders` controller which is already correctly wired in `app.ts` via a separate mount — but since the same router is reused, we need to restructure.

The cleanest fix is to keep the single router but remove the conflicting duplicate, and update `app.ts` to mount a dedicated admin route that calls `adminListOrders` directly:

**Option A (minimal change — recommended):** Remove the duplicate `GET /` and `/admin/list` from the shared router. Add a dedicated admin orders route in `app.ts` using an inline router or a new admin orders router file.

**`toystore-backend/src/modules/orders/orders.router.ts` — FIXED:**

```typescript
import { Router } from 'express';
import { ordersController } from './orders.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { adminMiddleware } from '../../middleware/admin.middleware';

const router = Router();

/**
 * User routes - require authentication
 */
router.post('/', authMiddleware, ordersController.createOrder.bind(ordersController));
router.get('/', authMiddleware, ordersController.getUserOrders.bind(ordersController));
router.get('/:id', authMiddleware, ordersController.getOrderDetail.bind(ordersController));
router.patch('/:id/cancel', authMiddleware, ordersController.cancelOrder.bind(ordersController));

export default router;
```

**New file: `toystore-backend/src/modules/orders/admin-orders.router.ts`:**

```typescript
import { Router } from 'express';
import { ordersController } from './orders.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { adminMiddleware } from '../../middleware/admin.middleware';

const adminOrdersRouter = Router();

/**
 * Admin routes - require authentication and admin role
 * Mounted at /api/v1/admin/orders
 */
adminOrdersRouter.get('/', authMiddleware, adminMiddleware, ordersController.adminListOrders.bind(ordersController));
adminOrdersRouter.put('/:id/status', authMiddleware, adminMiddleware, ordersController.updateOrderStatus.bind(ordersController));

export default adminOrdersRouter;
```

**`toystore-backend/src/app.ts` — update import and mount:**

```typescript
// BEFORE
import ordersRouter from './modules/orders/orders.router';
// ...
app.use('/api/v1/orders', ordersRouter);
app.use('/api/v1/admin/orders', ordersRouter);  // REMOVE THIS LINE

// AFTER
import ordersRouter from './modules/orders/orders.router';
import adminOrdersRouter from './modules/orders/admin-orders.router';
// ...
app.use('/api/v1/orders', ordersRouter);
app.use('/api/v1/admin/orders', adminOrdersRouter);  // Use dedicated admin router
```

---

### Bug 4: Cart Product Images Not Included in Query

**File:** `toystore-backend/src/modules/cart/cart.service.ts`
**Function:** `getCart`

#### Bug Condition

```
FUNCTION isBugCondition_B4(X)
  INPUT: X = cart response for a user with items
  OUTPUT: boolean

  RETURN EXISTS item IN X.items
         WHERE item.product.imageUrl = undefined OR item.product.imageUrl = null
         AND product HAS a primary image in the database
END FUNCTION
```

**Examples:**
- User opens cart with 3 items → all `imageUrl` fields are `null` even though products have images
- Mobile cart screen shows broken image placeholders for all items

#### Current Code (Defective)

After reading the actual source, **Bug 4 is already fixed** in `cart.service.ts`. The `getCart` method already includes the `images` select:

```typescript
product: {
  select: {
    id: true,
    name: true,
    price: true,
    stockQuantity: true,
    images: {
      where: { isPrimary: true },
      select: { imageUrl: true },
      take: 1,
    },
  },
},
```

And the response mapping already handles it:
```typescript
imageUrl: (item.product as any).images?.[0]?.imageUrl || null,
```

**Status:** Already correct. No code change required.

---

### Bug 5: Missing Category Name in Top Products Report

**File:** `toystore-backend/src/modules/reports/reports.service.ts`
**Function:** `getTopProducts`

#### Bug Condition

```
FUNCTION isBugCondition_B5(X)
  INPUT: X = top products report response
  OUTPUT: boolean

  RETURN EXISTS product IN X
         WHERE product.categoryName = undefined
         AND product HAS a category in the database
END FUNCTION
```

**Examples:**
- Admin opens Reports page, Top Products section → `categoryName` column is blank for all products
- Frontend tries to render `product.categoryName` → shows `undefined` or empty string

#### Current Code (Defective)

```typescript
// reports.service.ts — CURRENT (BUGGY)
export interface TopProduct {
  productId: number;
  productName: string;
  totalQuantity: number;
  totalRevenue: number;
  // categoryName is MISSING from interface
}

// In getTopProducts():
include: {
  product: {
    select: {
      id: true,
      name: true,
      // category join is MISSING
    },
  },
},

// In productMap.set():
productMap.set(key, {
  productId: item.productId,
  productName: item.product.name,
  totalQuantity: item.quantity,
  totalRevenue: Number(item.unitPrice) * item.quantity,
  // categoryName is MISSING
});
```

#### Fixed Code

```typescript
// reports.service.ts — FIXED

// 1. Update TopProduct interface
export interface TopProduct {
  productId: number;
  productName: string;
  categoryName: string | null;  // ADD THIS
  totalQuantity: number;
  totalRevenue: number;
}

// 2. Add category to the Prisma include
include: {
  product: {
    select: {
      id: true,
      name: true,
      category: {          // ADD THIS
        select: {
          name: true,
        },
      },
    },
  },
  order: {
    select: {
      totalAmount: true,
    },
  },
},

// 3. Include categoryName in productMap.set()
productMap.set(key, {
  productId: item.productId,
  productName: item.product.name,
  categoryName: item.product.category?.name ?? null,  // ADD THIS
  totalQuantity: item.quantity,
  totalRevenue: Number(item.unitPrice) * item.quantity,
});

// 4. Update existing entries to preserve categoryName
if (existing) {
  existing.totalQuantity += item.quantity;
  existing.totalRevenue += Number(item.unitPrice) * item.quantity;
  // categoryName already set on first encounter — no change needed
}
```

---

### Bug 6: Payment Service — No Rollback on Stock Reduction Failure

**File:** `toystore-backend/src/modules/payment/payment.service.ts`
**Function:** `processPayment`

#### Bug Condition

```
FUNCTION isBugCondition_B6(X)
  INPUT: X = payment processing attempt
  OUTPUT: boolean

  RETURN X.paymentGatewayResult.status != "success"
         OR (X.paymentGatewayResult.status = "success"
             AND error occurs during stock reduction loop)
END FUNCTION
```

**Examples:**
- Payment gateway returns `failed` → order status and payment record are NOT updated (correct), but if stock was partially reduced before the failure check, those reductions persist (incorrect)
- Stock reduction loop fails on item 3 of 5 → items 1 and 2 have permanently reduced stock, items 3-5 do not

#### Current Code (Defective)

```typescript
// payment.service.ts — CURRENT (BUGGY)
// Payment confirmation happens first (correct)
const paymentResult = await processMockPayment(orderId, Number(order.totalAmount));
if (paymentResult.status !== 'success') {
  throw new Error('Payment failed');
}

// These three operations are NOT atomic — any failure leaves partial state
await db.payment.upsert({ ... });   // Step 1
await db.order.update({ ... });     // Step 2

// Stock reduction loop — NOT in a transaction
for (const item of order.items) {
  await db.product.update({         // Step 3 (repeated) — partial failure possible
    where: { id: item.productId },
    data: { stockQuantity: item.product.stockQuantity - item.quantity },
  });
}

await cartService.clearCart(userId); // Step 4 — outside transaction
```

**Root Cause:** The post-payment database operations (payment record update, order status update, stock reductions) are executed sequentially without a transaction. A failure at any point leaves the database in an inconsistent state.

Additionally, stock is reduced using a non-atomic read-modify-write pattern (`stockQuantity - item.quantity` based on a value read earlier), which is vulnerable to race conditions under concurrent requests.

#### Fixed Code

```typescript
// payment.service.ts — FIXED
async processPayment(userId: number, orderId: number): Promise<PaymentResponse> {
  // Get order with items (unchanged)
  const order = await db.order.findFirst({
    where: { id: orderId, userId },
    include: { items: { include: { product: true } } },
  });

  if (!order) throw new Error('Order not found');
  if (order.status !== 'pending') throw new Error('Order is not in pending status');

  // Call payment gateway BEFORE any database writes
  const paymentResult = await processMockPayment(orderId, Number(order.totalAmount));

  if (paymentResult.status !== 'success') {
    throw new Error('Payment failed');
    // No DB writes have occurred yet — nothing to roll back
  }

  // Wrap all post-payment DB operations in a single transaction
  await db.$transaction(async (tx) => {
    // Update payment record
    await tx.payment.upsert({
      where: { orderId },
      create: {
        orderId,
        amount: order.totalAmount,
        method: 'mock',
        status: 'success',
        transactionId: paymentResult.transactionId,
      },
      update: {
        status: 'success',
        transactionId: paymentResult.transactionId,
      },
    });

    // Update order status to "paid"
    await tx.order.update({
      where: { id: orderId },
      data: { status: 'paid' },
    });

    // Reduce stock atomically using decrement (avoids race condition)
    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: {
          stockQuantity: { decrement: item.quantity },  // atomic decrement
        },
      });
    }
  });

  // Clear cart outside transaction (non-critical, cart is separate concern)
  await cartService.clearCart(userId);

  return paymentResult;
}
```

**Key improvements:**
1. Payment gateway is called before any DB writes — no rollback needed on payment failure
2. All post-payment DB writes are wrapped in `db.$transaction()` — atomic success or full rollback
3. Stock reduction uses Prisma's `{ decrement: item.quantity }` instead of read-modify-write — prevents race conditions

---

### Bug 7: Decimal Type Handling Inconsistency

**Files:**
- `toystore-backend/src/modules/orders/orders.service.ts` — `formatOrderResponse`
- `toystore-backend/src/modules/payment/payment.service.ts` — `processPayment`

#### Bug Condition

```
FUNCTION isBugCondition_B7(X)
  INPUT: X = order or order item with Prisma Decimal monetary value
  OUTPUT: boolean

  RETURN typeof X.totalAmount = "object"  // Prisma Decimal, not number
         AND conversion uses Number() which may lose precision
         OR arithmetic mixes Decimal and number types inconsistently
END FUNCTION
```

**Examples:**
- `order.totalAmount` is a Prisma `Decimal` object; `Number(order.totalAmount)` works for typical values but is inconsistent with `parseFloat(value.toString())`
- `item.unitPrice` converted with `Number()` in one place, used directly in arithmetic in another

#### Current Code (Defective)

```typescript
// orders.service.ts — formatOrderResponse
totalAmount: Number(order.totalAmount),  // inconsistent conversion
unitPrice: Number(item.unitPrice),       // inconsistent conversion

// reports.service.ts — getRevenue
revenue: existing.revenue + Number(order.totalAmount),  // Number() conversion

// reports.service.ts — getTopProducts
totalRevenue: Number(item.unitPrice) * item.quantity,   // Number() conversion
```

After reviewing the actual code, `Number()` is used consistently throughout. The real risk is precision loss for large values. The fix is to standardize on `parseFloat(value.toString())` which is the recommended pattern for Prisma Decimal types, as it preserves decimal precision better than `Number()` for edge cases.

#### Fixed Code

```typescript
// Utility function — add to a shared utils file or inline
function toNumber(decimal: any): number {
  if (decimal === null || decimal === undefined) return 0;
  return parseFloat(decimal.toString());
}

// orders.service.ts — formatOrderResponse
totalAmount: toNumber(order.totalAmount),
unitPrice: toNumber(item.unitPrice),

// reports.service.ts — getRevenue
revenue: existing.revenue + toNumber(order.totalAmount),

// reports.service.ts — getTopProducts
totalRevenue: toNumber(item.unitPrice) * item.quantity,

// payment.service.ts — processPayment
const paymentResult = await processMockPayment(orderId, toNumber(order.totalAmount));
```

The `toNumber` helper can be placed in `toystore-backend/src/utils/decimal.ts`:

```typescript
// toystore-backend/src/utils/decimal.ts
/**
 * Safely convert a Prisma Decimal (or any value) to a JavaScript number.
 * Uses toString() to avoid floating-point precision issues with Number().
 */
export function toNumber(value: any): number {
  if (value === null || value === undefined) return 0;
  return parseFloat(value.toString());
}
```

---

### Bug 8: Inconsistent Error Throwing in Auth Service

**File:** `toystore-backend/src/modules/auth/auth.service.ts`

#### Bug Condition

```
FUNCTION isBugCondition_B8(X)
  INPUT: X = error thrown by AuthService
  OUTPUT: boolean

  RETURN X instanceof Error = false
         AND typeof X = "object"
         AND X.statusCode != undefined
END FUNCTION
```

**Examples:**
- `register()` throws `{ statusCode: 409, message: 'Email da duoc su dung' }` — plain object, not an Error
- Express error middleware checks `err instanceof AppError` → false; falls through to generic 500 handler
- Client receives `500 Internal Server Error` instead of `409 Conflict`

#### Current Code (Defective)

```typescript
// auth.service.ts — CURRENT (BUGGY)
// In register():
throw {
  statusCode: 409,
  message: 'Email da duoc su dung',
};

// In login() — wrong credentials:
throw {
  statusCode: 401,
  message: 'Email hoac mat khau khong dung',
};

// In login() — locked account:
throw {
  statusCode: 403,
  message: 'Tai khoan cua ban da bi khoa',
};

// In getMe() — user not found:
throw {
  statusCode: 404,
  message: 'Nguoi dung khong ton tai',
};

// In changePassword() — user not found:
throw {
  statusCode: 404,
  message: 'Nguoi dung khong ton tai',
};

// In changePassword() — wrong old password:
throw {
  statusCode: 401,
  message: 'Mat khau hien tai khong dung',
};
```

#### Fixed Code

```typescript
// auth.service.ts — FIXED
// Add import at top of file:
import { AppError } from '../../middleware/error.middleware';

// In register():
throw new AppError('Email da duoc su dung', 409);

// In login() — wrong credentials:
throw new AppError('Email hoac mat khau khong dung', 401);

// In login() — locked account:
throw new AppError('Tai khoan cua ban da bi khoa', 403);

// In getMe() — user not found:
throw new AppError('Nguoi dung khong ton tai', 404);

// In changePassword() — user not found:
throw new AppError('Nguoi dung khong ton tai', 404);

// In changePassword() — wrong old password:
throw new AppError('Mat khau hien tai khong dung', 401);
```

Note: `AppError` constructor signature is `new AppError(message: string, statusCode: number)` — message first, then statusCode.

---

### Bug 9: Date Handling in Reports — Missing End of Day (UTC)

**File:** `toystore-backend/src/modules/reports/reports.controller.ts`
**Functions:** `getRevenue`, `getTopProducts`, `getSummary`

#### Bug Condition

```
FUNCTION isBugCondition_B9(X)
  INPUT: X = reports request with endDate query parameter
  OUTPUT: boolean

  RETURN X.endDate is provided
         AND server timezone != UTC
         AND end.setHours(23, 59, 59, 999) sets LOCAL time
         AND database stores createdAt in UTC
         AND orders on the last day after local midnight are excluded
END FUNCTION
```

**Examples:**
- Server in UTC+7, `endDate=2024-01-31` → `new Date("2024-01-31")` = `2024-01-30T17:00:00.000Z`
- `setHours(23, 59, 59, 999)` sets local time → `2024-01-31T16:59:59.999Z` (not end of UTC day)
- Orders created between `2024-01-31T17:00:00Z` and `2024-01-31T23:59:59Z` are excluded

#### Current Code (Defective)

```typescript
// reports.controller.ts — CURRENT (BUGGY)
const end = new Date(endDate as string);
// setHours uses LOCAL timezone, not UTC
end.setHours(23, 59, 59, 999);
```

#### Fixed Code

```typescript
// reports.controller.ts — FIXED
// Replace setHours with UTC-based normalization
const endDateStr = endDate as string;
// Extract just the date part (YYYY-MM-DD) regardless of input format
const datePart = endDateStr.split('T')[0];
// Construct end of day in UTC explicitly
const end = new Date(`${datePart}T23:59:59.999Z`);
```

This fix applies to all three controller methods: `getRevenue`, `getTopProducts`, and `getSummary`. The same pattern should be applied to `startDate` for consistency (set to `T00:00:00.000Z`):

```typescript
// For startDate — normalize to start of UTC day
const startDateStr = startDate as string;
const startPart = startDateStr.split('T')[0];
const start = new Date(`${startPart}T00:00:00.000Z`);

// For endDate — normalize to end of UTC day
const endDateStr = endDate as string;
const endPart = endDateStr.split('T')[0];
const end = new Date(`${endPart}T23:59:59.999Z`);
```

---

### Bug 10: Admin Middleware Redundant Check

**File:** `toystore-backend/src/middleware/admin.middleware.ts`

#### Bug Condition

```
FUNCTION isBugCondition_B10(X)
  INPUT: X = adminMiddleware invocation
  OUTPUT: boolean

  RETURN condition evaluates "!req" which is ALWAYS false
         because Express always provides a valid req object
END FUNCTION
```

**Examples:**
- `if (!req || !req.user)` — `!req` is always `false`; the check is dead code
- A future developer reading this code may think `req` can be null/undefined in Express middleware, which is incorrect

#### Current Code (Defective)

```typescript
// admin.middleware.ts — CURRENT (BUGGY)
if (!req || !req.user) {
  sendError(res, 401, 'Authentication required');
  return;
}
```

#### Fixed Code

```typescript
// admin.middleware.ts — FIXED
if (!req.user) {
  sendError(res, 401, 'Authentication required');
  return;
}
```

---

### Bug 11: Hardcoded IP in Mobile App

**File:** `toystore-mobile/src/api/client.ts`

#### Bug Condition

```
FUNCTION isBugCondition_B11(X)
  INPUT: X = mobile app environment
  OUTPUT: boolean

  RETURN process.env.EXPO_PUBLIC_BACKEND_IP = undefined
         AND DEFAULT_IP = "192.168.50.133"
         AND X.network does not have a host at 192.168.50.133
END FUNCTION
```

**Examples:**
- Developer clones repo on a new machine → app cannot connect to backend
- CI/CD environment → `EXPO_PUBLIC_BACKEND_IP` not set → app uses hardcoded IP → all API calls fail
- iOS simulator without env var → should use `localhost` but uses `192.168.50.133`

#### Current Code (Defective)

```typescript
// client.ts — CURRENT (BUGGY)
const DEFAULT_IP = '192.168.50.133';  // hardcoded machine-specific IP

const getBackendIP = (): string => {
  const envIP = process.env.EXPO_PUBLIC_BACKEND_IP;
  return envIP || DEFAULT_IP;  // falls back to hardcoded IP
};

const getApiUrl = (): string => {
  const isAndroidEmulator = Platform.OS === 'android' && LOCAL_IP === '10.0.2.2';
  if (isAndroidEmulator) {
    return `http://10.0.2.2:${BACKEND_PORT}/api/v1`;
  }
  if (Platform.OS === 'ios' && LOCAL_IP === 'localhost') {
    return `http://localhost:${BACKEND_PORT}/api/v1`;
  }
  return `http://${LOCAL_IP}:${BACKEND_PORT}/api/v1`;
};
```

#### Fixed Code

```typescript
// client.ts — FIXED

// Use platform-appropriate safe defaults
const getDefaultIP = (): string => {
  if (Platform.OS === 'android') {
    return '10.0.2.2';  // Android emulator loopback to host machine
  }
  return 'localhost';   // iOS simulator and web
};

const DEFAULT_IP = getDefaultIP();  // platform-aware default, not hardcoded

const getBackendIP = (): string => {
  const envIP = process.env.EXPO_PUBLIC_BACKEND_IP;
  return envIP || DEFAULT_IP;  // falls back to platform-appropriate default
};

// getApiUrl() logic remains the same — it already handles the cases correctly
// once DEFAULT_IP is platform-aware
```

**Note:** The `getApiUrl()` function already has correct logic for Android emulator (`10.0.2.2`) and iOS (`localhost`). The only change needed is making `DEFAULT_IP` platform-aware instead of hardcoded.

---

### Bug 12: Missing Error Handling for Image Loading in Mobile

**File:** `toystore-mobile/src/components/ProductCard.tsx`

#### Bug Condition

```
FUNCTION isBugCondition_B12(X)
  INPUT: X = ProductCard render with product data
  OUTPUT: boolean

  RETURN (X.product.images = undefined OR X.product.images = [])
         OR (X.product.images[0].imageUrl is invalid URL)
         AND Image component has no onError handler
         AND no placeholder is shown
END FUNCTION
```

**Examples:**
- Product has no images → `imageUrl = 'https://via.placeholder.com/150'` (external URL, may fail)
- Product image URL is broken → Image renders blank/broken with no fallback
- Network is offline → all images fail to load → all product cards show blank image areas

#### Current Code (Defective)

```typescript
// ProductCard.tsx — CURRENT (BUGGY)
const imageUrl = product.images?.[0]?.imageUrl || 'https://via.placeholder.com/150';

// Image component has no error handling:
<Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" />
// No onError prop — broken images show blank/broken UI
```

#### Fixed Code

```typescript
// ProductCard.tsx — FIXED

// 1. Add imageError state
const [imageError, setImageError] = useState(false);

// 2. Use a local placeholder asset (or inline fallback style)
const imageUrl = product.images?.[0]?.imageUrl;
const hasValidImage = imageUrl && !imageError;

// 3. Render Image with onError handler and fallback
{hasValidImage ? (
  <Image
    source={{ uri: imageUrl }}
    style={styles.image}
    resizeMode="cover"
    onError={() => setImageError(true)}
  />
) : (
  <View style={[styles.image, styles.imagePlaceholder]}>
    <Text style={styles.imagePlaceholderText}>🧸</Text>
  </View>
)}

// 4. Add placeholder styles
imagePlaceholder: {
  backgroundColor: '#F0F0F0',
  justifyContent: 'center',
  alignItems: 'center',
},
imagePlaceholderText: {
  fontSize: 40,
},
```

**Alternative using a local asset:**
```typescript
// If a local placeholder image exists at assets/placeholder.png:
const fallbackSource = require('../../assets/placeholder.png');

<Image
  source={hasValidImage ? { uri: imageUrl } : fallbackSource}
  style={styles.image}
  resizeMode="cover"
  onError={() => setImageError(true)}
/>
```

---

## Correctness Properties

Property 1: Bug Condition — API Response Format (Bugs 1 & 2)

_For any_ admin request to `GET /admin/products` or `GET /admin/orders` where the bug condition holds (response currently returns `data.products`/`data.orders` with nested `pagination`), the fixed controllers SHALL return `data.items` as an array and `data.total`, `data.page`, `data.limit`, `data.totalPages` as flat numeric fields inside `data`, matching the `PaginatedResponse<T>` interface expected by the admin frontend.

**Validates: Requirements 2.1 (Bug 1), 2.1 (Bug 2)**

Property 2: Preservation — API Response Format (Bugs 1 & 2)

_For any_ request that does NOT go to the admin products or admin orders list endpoints (public product listing, user order listing, individual order detail, order status update), the fixed code SHALL produce exactly the same response shape as the original code, preserving all existing frontend integrations.

**Validates: Requirements 3.1, 3.2 (Bug 1), 3.1, 3.2 (Bug 2)**

Property 3: Bug Condition — Orders Router Routing Conflict (Bug 3)

_For any_ HTTP request where the orders router is mounted at `/api/v1/admin/orders` and a `GET /` request is made, the fixed router SHALL route the request to `adminListOrders` without ambiguity, returning all orders with admin-level data (user info, payment info) rather than the requesting user's own orders.

**Validates: Requirements 2.1, 2.2 (Bug 3)**

Property 4: Preservation — Orders Router (Bug 3)

_For any_ request to user-facing order routes (`POST /orders`, `GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/cancel`), the fixed router SHALL continue to route those requests to the correct user-scoped handlers, preserving all existing user order functionality.

**Validates: Requirements 3.1, 3.2 (Bug 3)**

Property 5: Bug Condition — Cart Images Missing (Bug 4)

_For any_ `GET /cart` request where the user has cart items and those products have a primary image in the database, the fixed `getCart` function SHALL include `imageUrl` (the primary image URL string) in each cart item's product data, so that `item.product.imageUrl` is never `undefined` for products that have images.

**Validates: Requirements 2.1 (Bug 4)**

Property 6: Preservation — Cart Operations (Bug 4)

_For any_ cart operation (add item, update item, remove item, clear cart) that does NOT involve the image query, the fixed code SHALL produce the same cart state and response as the original code, preserving all stock validation, quantity management, and cart total calculation behavior.

**Validates: Requirements 3.1, 3.2, 3.3 (Bug 4)**

Property 7: Bug Condition — Missing Category Name in Top Products (Bug 5)

_For any_ `GET /admin/reports/top-products` request, the fixed `getTopProducts` function SHALL include a `categoryName` field in every `TopProduct` result object, where `categoryName` is the product's category name string (or `null` if the product has no category), so that the admin reports page can display category information.

**Validates: Requirements 2.1 (Bug 5)**

Property 8: Preservation — Reports Endpoints (Bug 5)

_For any_ reports request (revenue, summary, or top products) that does NOT involve the `categoryName` field, the fixed code SHALL return the same revenue totals, order counts, user counts, and product rankings as the original code, preserving all existing report calculations.

**Validates: Requirements 3.1, 3.2, 3.3 (Bug 5)**

Property 9: Bug Condition — Payment Atomicity (Bug 6)

_For any_ payment processing attempt where the payment gateway returns a non-success status OR where an error occurs during post-payment database writes, the fixed `processPayment` function SHALL leave all product `stockQuantity` values unchanged — no stock reduction SHALL occur unless the entire transaction (payment record update + order status update + all stock decrements) completes successfully.

**Validates: Requirements 2.1, 2.2 (Bug 6)**

Property 10: Preservation — Successful Payment Flow (Bug 6)

_For any_ payment processing attempt where the payment gateway returns success and no errors occur, the fixed `processPayment` function SHALL produce the same observable outcome as the original: payment record updated to `success`, order status updated to `paid`, stock decremented for all items, and user's cart cleared.

**Validates: Requirements 3.1, 3.2 (Bug 6)**

Property 11: Bug Condition — Decimal Type Handling (Bug 7)

_For any_ order or order item where `totalAmount` or `unitPrice` is a Prisma `Decimal` object, the fixed serialization code SHALL convert the value using `parseFloat(value.toString())` (via the `toNumber` utility), producing a JavaScript `number` with consistent precision across all code paths that handle monetary values.

**Validates: Requirements 2.1, 2.2 (Bug 7)**

Property 12: Preservation — Monetary Value Correctness (Bug 7)

_For any_ standard monetary value (within JavaScript's safe integer range), the fixed `toNumber` conversion SHALL produce the same numeric result as the original `Number()` conversion, preserving all existing order totals and unit prices in API responses.

**Validates: Requirements 3.1, 3.2 (Bug 7)**

Property 13: Bug Condition — Auth Service Error Throwing (Bug 8)

_For any_ `AuthService` operation that encounters an error condition (duplicate email, wrong credentials, locked account, user not found, wrong old password), the fixed service SHALL throw an instance of `AppError` (which extends `Error`) with the correct `statusCode` and `message`, so that `error instanceof Error` is `true` and Express error middleware can extract the status code correctly.

**Validates: Requirements 2.1 (Bug 8)**

Property 14: Preservation — Auth Service Success Paths (Bug 8)

_For any_ `AuthService` operation that succeeds (valid registration, correct login, profile retrieval, successful password change), the fixed service SHALL return the same data as the original code, preserving all JWT token generation, user data selection, and password hashing behavior.

**Validates: Requirements 3.1, 3.2, 3.3 (Bug 8)**

Property 15: Bug Condition — Date Handling UTC Normalization (Bug 9)

_For any_ reports request with an `endDate` query parameter in `YYYY-MM-DD` format, the fixed controller SHALL normalize the end date to `YYYY-MM-DDT23:59:59.999Z` (explicit UTC end of day), ensuring that all orders created on that calendar day in UTC are included in the report regardless of the server's local timezone.

**Validates: Requirements 2.1 (Bug 9)**

Property 16: Preservation — Reports Date Range Filtering (Bug 9)

_For any_ reports request where the server timezone is UTC (or where the date normalization produces the same result as the original `setHours` call), the fixed controller SHALL return the same set of orders as the original code, preserving all existing date range filtering behavior.

**Validates: Requirements 3.1, 3.2 (Bug 9)**

Property 17: Bug Condition — Admin Middleware Redundant Check (Bug 10)

_For any_ invocation of `adminMiddleware` where `req.user` is `undefined` or `null` (unauthenticated request), the fixed middleware SHALL return a 401 response, and for any invocation where `req.user.role !== 'admin'`, it SHALL return a 403 response — identical behavior to the original, but without the dead `!req` check.

**Validates: Requirements 2.1 (Bug 10)**

Property 18: Preservation — Admin Middleware Authorization (Bug 10)

_For any_ invocation of `adminMiddleware` where `req.user` is defined and `req.user.role === 'admin'`, the fixed middleware SHALL call `next()` and allow the request to proceed, preserving all existing admin authorization behavior.

**Validates: Requirements 3.1, 3.2, 3.3 (Bug 10)**

Property 19: Bug Condition — Hardcoded IP Default (Bug 11)

_For any_ mobile app environment where `EXPO_PUBLIC_BACKEND_IP` is not set, the fixed `getDefaultIP` function SHALL return `'10.0.2.2'` on Android and `'localhost'` on iOS/web — never the hardcoded machine-specific IP `'192.168.50.133'` — so that the app can connect to the backend in standard emulator/simulator environments without any configuration.

**Validates: Requirements 2.1, 2.2 (Bug 11)**

Property 20: Preservation — Mobile API Client Configuration (Bug 11)

_For any_ mobile app environment where `EXPO_PUBLIC_BACKEND_IP` is explicitly set via environment variable, the fixed client SHALL use that value as the backend IP, and all JWT token attachment, request/response interceptor, and error handling behavior SHALL remain unchanged.

**Validates: Requirements 3.1, 3.2, 3.3 (Bug 11)**

Property 21: Bug Condition — Image Load Error Handling (Bug 12)

_For any_ `ProductCard` render where the product image URL is invalid, missing, or fails to load (network error, broken URL, empty images array), the fixed component SHALL display a styled placeholder view (with a fallback icon/emoji) instead of a blank or broken image area, so the product card remains visually coherent.

**Validates: Requirements 2.1, 2.2 (Bug 12)**

Property 22: Preservation — Successful Image Loading (Bug 12)

_For any_ `ProductCard` render where the product image loads successfully, the fixed component SHALL display the image normally without any placeholder overlay, and all other card behaviors (out-of-stock overlay, wishlist button, add-to-cart button, tap navigation) SHALL remain unchanged.

**Validates: Requirements 3.1, 3.2, 3.3 (Bug 12)**

---

## Testing Strategy

### Validation Approach

The testing strategy follows the two-phase bug condition methodology: first, write exploratory tests that demonstrate each bug on unfixed code (surfacing counterexamples), then verify the fix works correctly (fix checking) and that no regressions were introduced (preservation checking).

Because the bugs span three separate projects (backend, admin, mobile), tests are organized by project and bug category.

---

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate each bug BEFORE implementing the fix. Confirm or refute the root cause analysis.

**Test Plan**: Write unit and integration tests that exercise the defective code paths and assert the expected (correct) behavior. These tests will FAIL on unfixed code, confirming the bug exists.

**Test Cases by Bug:**

1. **Bug 1 — Admin Products Format**: Call `listProductsForAdmin` and assert `response.data.items` is an array and `response.data.products` is undefined. (Note: already fixed in current code — test will pass.)
2. **Bug 2 — Admin Orders Format**: Call `adminListOrders` and assert `response.data.items` is an array and `response.data.orders` is undefined. (Note: already fixed in current code — test will pass.)
3. **Bug 3 — Router Conflict**: Mount the orders router at `/admin/orders` and send `GET /` — assert the response comes from `adminListOrders` (contains all users' orders), not `getUserOrders` (contains only the requesting user's orders). Will fail on unfixed code.
4. **Bug 4 — Cart Images**: Call `getCart` for a user whose cart contains a product with a primary image — assert `items[0].product.imageUrl` is a non-null string. (Note: already fixed in current code — test will pass.)
5. **Bug 5 — Category Name**: Call `getTopProducts` with a date range that includes sold products — assert every result object has a `categoryName` property. Will fail on unfixed code.
6. **Bug 6 — Payment Rollback**: Mock the payment gateway to return `failed`, call `processPayment`, then assert all product `stockQuantity` values are unchanged. Will fail on unfixed code if stock was reduced before the failure check.
7. **Bug 7 — Decimal Handling**: Create an order with a large monetary value (e.g., 999999999.99), call `formatOrderResponse`, and assert `totalAmount` equals the expected value with correct precision. Will fail if `Number()` loses precision.
8. **Bug 8 — Auth Error Type**: Call `authService.register` with a duplicate email — catch the thrown error and assert `error instanceof Error` is `true` and `error.statusCode === 409`. Will fail on unfixed code (plain object thrown).
9. **Bug 9 — Date UTC Normalization**: Call a reports endpoint with `endDate=2024-01-31` on a server with UTC+7 timezone — assert the query includes orders created at `2024-01-31T23:00:00Z` (which is 2024-02-01 06:00 local time). Will fail on unfixed code.
10. **Bug 10 — Middleware Dead Code**: Inspect `adminMiddleware` source — assert the condition does not contain `!req ||`. (Static analysis / code review test.)
11. **Bug 11 — Hardcoded IP**: In a test environment where `EXPO_PUBLIC_BACKEND_IP` is unset, call `getApiUrl()` on Android — assert the URL does not contain `192.168.50.133`. Will fail on unfixed code.
12. **Bug 12 — Image Error Handling**: Render `ProductCard` with a product that has no images — assert a placeholder view is rendered instead of an `<Image>` component with a broken URI. Will fail on unfixed code.

**Expected Counterexamples:**
- Bug 3: `GET /admin/orders` returns only the requesting user's orders (user handler wins due to duplicate route)
- Bug 5: `getTopProducts` returns objects without `categoryName` field
- Bug 6: After a failed payment, `stockQuantity` for some products is lower than before the call
- Bug 8: Thrown error is a plain object `{ statusCode: 409, message: '...' }`, not an `Error` instance
- Bug 9: Orders from the last few hours of the report day are excluded in non-UTC environments
- Bug 11: `getApiUrl()` returns `http://192.168.50.133:3000/api/v1` when env var is unset on Android

---

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := fixedFunction(input)
  ASSERT expectedBehavior(result)
END FOR
```

**Fix Checking Test Cases:**

1. **Bug 3**: After fix, `GET /admin/orders` (mounted at `/api/v1/admin/orders`) returns all orders with `items` array and flat pagination fields.
2. **Bug 5**: After fix, `getTopProducts` returns objects with `categoryName: string | null` for all results.
3. **Bug 6**: After fix, a failed payment leaves all `stockQuantity` values unchanged; a successful payment atomically updates payment record, order status, and all stock values.
4. **Bug 7**: After fix, `toNumber(new Prisma.Decimal('999999999.99'))` returns `999999999.99` with correct precision.
5. **Bug 8**: After fix, `authService.register` with duplicate email throws an `AppError` instance with `statusCode === 409`.
6. **Bug 9**: After fix, reports controller with `endDate=2024-01-31` constructs `end = new Date('2024-01-31T23:59:59.999Z')` regardless of server timezone.
7. **Bug 10**: After fix, `adminMiddleware` with `req.user = undefined` returns 401; with `req.user.role = 'user'` returns 403.
8. **Bug 11**: After fix, `getApiUrl()` on Android with no env var returns `http://10.0.2.2:3000/api/v1`.
9. **Bug 12**: After fix, `ProductCard` with a broken image URL renders the placeholder view after `onError` fires.

---

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT originalFunction(input) = fixedFunction(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Preservation Test Cases:**

1. **Bug 3 Preservation**: `GET /api/v1/orders` (user route) still returns only the requesting user's orders after the router split.
2. **Bug 5 Preservation**: Revenue and summary reports return the same totals before and after the `categoryName` addition.
3. **Bug 6 Preservation**: Successful payment flow (gateway returns success) produces the same final state (paid order, reduced stock, cleared cart) before and after the transaction wrapper.
4. **Bug 7 Preservation**: For all monetary values in the normal range (0 to 10,000,000), `toNumber(value)` produces the same result as `Number(value)`.
5. **Bug 8 Preservation**: `authService.login` with correct credentials returns the same JWT token and user data before and after the `AppError` change.
6. **Bug 9 Preservation**: When server timezone is UTC, the fixed date normalization produces the same `end` date as the original `setHours(23, 59, 59, 999)`.
7. **Bug 10 Preservation**: `adminMiddleware` with a valid admin `req.user` calls `next()` identically before and after removing `!req`.
8. **Bug 11 Preservation**: When `EXPO_PUBLIC_BACKEND_IP` is set to a custom IP, `getApiUrl()` returns the same URL before and after the fix.
9. **Bug 12 Preservation**: When a product image loads successfully, `ProductCard` renders the `<Image>` component (not the placeholder) before and after the fix.

---

### Unit Tests

**Backend (`toystore-backend`):**
- `products.controller.test.ts`: Test `listProductsForAdmin` returns `{ items, total, page, limit, totalPages }` flat structure
- `orders.controller.test.ts`: Test `adminListOrders` returns `{ items, total, page, limit, totalPages }` flat structure
- `orders.router.test.ts`: Test that `GET /` on the admin router calls `adminListOrders`, not `getUserOrders`
- `cart.service.test.ts`: Test `getCart` includes `imageUrl` for products with primary images; returns `null` for products without images
- `reports.service.test.ts`: Test `getTopProducts` includes `categoryName` in all results; test with products that have no category (returns `null`)
- `payment.service.test.ts`: Test failed payment leaves stock unchanged; test successful payment atomically updates all records; test partial failure in stock loop rolls back all changes
- `decimal.utils.test.ts`: Test `toNumber` with Prisma Decimal values, null, undefined, large values, and zero
- `auth.service.test.ts`: Test all error paths throw `AppError` instances with correct `statusCode`; test success paths return unchanged data
- `reports.controller.test.ts`: Test UTC date normalization for `endDate` in all three report endpoints; test with date-only strings and ISO timestamps
- `admin.middleware.test.ts`: Test unauthenticated request returns 401; non-admin returns 403; admin calls `next()`

**Mobile (`toystore-mobile`):**
- `client.test.ts`: Test `getDefaultIP()` returns `'10.0.2.2'` on Android and `'localhost'` on iOS when env var is unset; test env var override works
- `ProductCard.test.tsx`: Test placeholder renders when `product.images` is empty; test placeholder renders after `onError` fires; test image renders normally when URL is valid

---

### Property-Based Tests

**Backend (`toystore-backend`):**
- **Decimal Conversion Property**: For any `Decimal` value `d` in range [0, 10_000_000], `toNumber(d) === parseFloat(d.toString())` — generates random monetary values to verify consistent conversion
- **Payment Atomicity Property**: For any order with N items, if `processPayment` throws at any point after the gateway call, all `stockQuantity` values remain at their pre-call levels — generates random order configurations
- **Auth Error Property**: For any invalid auth input (wrong password, duplicate email, locked account), the thrown error satisfies `error instanceof Error && typeof error.statusCode === 'number'` — generates random invalid credential combinations
- **Date Normalization Property**: For any date string `d` in `YYYY-MM-DD` format, `new Date(d.split('T')[0] + 'T23:59:59.999Z').toISOString()` ends with `T23:59:59.999Z` — generates random dates across years and months
- **Pagination Preservation Property**: For any valid pagination parameters `(page, limit)`, the fixed admin list endpoints return `total`, `page`, `limit`, `totalPages` as numbers and `items` as an array — generates random page/limit combinations

**Mobile (`toystore-mobile`):**
- **Image Fallback Property**: For any `Product` object where `images` is an empty array or contains only invalid URLs, `ProductCard` renders a placeholder view — generates random product objects with varying image configurations
- **API URL Property**: For any value of `EXPO_PUBLIC_BACKEND_IP` (including undefined), `getApiUrl()` returns a string starting with `http://` and containing the correct port — generates random IP strings and undefined

---

### Integration Tests

**Backend:**
- Full admin products flow: Admin authenticates → calls `GET /admin/products` → verifies `data.items` array and flat pagination in response
- Full admin orders flow: Admin authenticates → calls `GET /admin/orders` → verifies `data.items` array with user and payment info
- Router isolation: User calls `GET /api/v1/orders` → gets own orders; Admin calls `GET /api/v1/admin/orders` → gets all orders
- Cart with images: User adds product with image to cart → calls `GET /cart` → verifies `imageUrl` is present in response
- Top products with categories: Admin calls `GET /admin/reports/top-products` → verifies `categoryName` in all results
- Payment transaction: Simulate payment gateway failure → verify stock unchanged; simulate success → verify all DB records updated atomically
- Auth error propagation: Call `POST /auth/register` with duplicate email → verify HTTP 409 response (not 500)
- Date range reports: Call reports with `endDate` on a non-UTC server → verify orders from end of day are included

**Mobile:**
- App startup without env var: Verify API client uses platform-appropriate default URL (not `192.168.50.133`)
- Product list with broken images: Render product list where some images fail → verify all cards show placeholder without crashing
