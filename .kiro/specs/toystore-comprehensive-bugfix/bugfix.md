# Bugfix Requirements Document

## Introduction

This document captures the requirements for fixing 12 bugs identified across the three parts of the Toystore project: `toystore-backend` (Node.js/Express + Prisma), `toystore-admin` (React/Vite admin panel), and `toystore-mobile` (React Native/Expo). The bugs range from critical API contract mismatches that break entire pages, to data integrity issues in payment processing, to missing query fields and hardcoded configuration values. Fixing these bugs will restore correct functionality in the admin panel, ensure data consistency in the backend, and improve reliability in the mobile app.

---

## Bug Analysis

---

### Bug 1: Admin Products API Response Format Mismatch

**Bug Condition C(X):** A request is made to `GET /admin/products` from the admin frontend.

#### Current Behavior (Defect)

1.1 WHEN the admin frontend calls `GET /admin/products`, THEN the system returns `data.products` and `data.pagination` (nested object) but the admin client reads `data.items` and flat pagination fields (`data.total`, `data.page`, `data.limit`, `data.totalPages`), causing the products list to be `undefined` and pagination to be broken.

#### Expected Behavior (Correct)

2.1 WHEN the admin frontend calls `GET /admin/products`, THEN the system SHALL return a response where `data.items` contains the product array and `data.total`, `data.page`, `data.limit`, `data.totalPages` are flat top-level fields inside `data`, matching the `PaginatedResponse<Product>` interface expected by the admin client.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN the public frontend calls `GET /products`, THEN the system SHALL CONTINUE TO return the product list correctly with the same response shape it currently uses.
3.2 WHEN an admin creates, updates, or deletes a product, THEN the system SHALL CONTINUE TO perform those operations successfully and return the correct product data.

---

### Bug 2: Admin Orders API Response Format Mismatch

**Bug Condition C(X):** A request is made to `GET /admin/orders` from the admin frontend.

#### Current Behavior (Defect)

1.1 WHEN the admin frontend calls `GET /admin/orders`, THEN the system returns `{ orders, pagination: { total, page, limit, totalPages } }` but the admin client reads `data.items` and flat pagination fields, causing the orders list to be `undefined` and pagination to be broken.

#### Expected Behavior (Correct)

2.1 WHEN the admin frontend calls `GET /admin/orders`, THEN the system SHALL return a response where `data.items` contains the orders array and `data.total`, `data.page`, `data.limit`, `data.totalPages` are flat top-level fields inside `data`, matching the `PaginatedResponse<Order>` interface expected by the admin client.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN a user calls `GET /orders` to retrieve their own orders, THEN the system SHALL CONTINUE TO return the orders list correctly.
3.2 WHEN an admin updates an order status, THEN the system SHALL CONTINUE TO perform the update and return the correct order data.

---

### Bug 3: Orders Router Routing Conflict

**Bug Condition C(X):** The orders router is mounted at `/api/v1/admin/orders` and a request is made to the admin orders list endpoint.

#### Current Behavior (Defect)

1.1 WHEN the orders router is mounted at `/api/v1/admin/orders` and a `GET` request is made to `/api/v1/admin/orders/admin/list`, THEN the system resolves the path as `/api/v1/admin/orders/admin/list` (double `admin` segment), which is an incorrect and unreachable URL.
1.2 WHEN the router defines both `GET /` (user list) and `GET /` (admin list) on the same path, THEN the system registers a duplicate route, causing ambiguous routing behavior where the first matching handler always wins.

#### Expected Behavior (Correct)

2.1 WHEN the orders router is mounted at `/api/v1/admin/orders`, THEN the system SHALL route `GET /api/v1/admin/orders` to the admin list handler without any duplicate or conflicting route definitions.
2.2 WHEN the orders router is mounted at `/api/v1/orders`, THEN the system SHALL route `GET /api/v1/orders` to the user orders handler, keeping user and admin routes cleanly separated.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN a user makes a `GET /api/v1/orders` request, THEN the system SHALL CONTINUE TO return that user's own orders.
3.2 WHEN an admin makes a `PUT /api/v1/admin/orders/:id/status` request, THEN the system SHALL CONTINUE TO update the order status correctly.

---

### Bug 4: Cart Product Images Not Included in Query

**Bug Condition C(X):** A user retrieves their cart and the cart contains at least one item.

#### Current Behavior (Defect)

1.1 WHEN a user calls `GET /cart` and their cart has items, THEN the system accesses `item.product.images?.[0]?.imageUrl` in the response mapping but `images` is not included in the Prisma `select` statement for the product, causing `imageUrl` to always be `undefined` or `null` in the cart response.

#### Expected Behavior (Correct)

2.1 WHEN a user calls `GET /cart` and their cart has items, THEN the system SHALL include `images` (filtered to `isPrimary: true`, limited to 1) in the Prisma product select, so that `imageUrl` in each cart item reflects the product's primary image URL (or `null` if no image exists).

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN a user adds an item to the cart, THEN the system SHALL CONTINUE TO validate stock, update quantities, and return the updated cart correctly.
3.2 WHEN a user removes an item from the cart, THEN the system SHALL CONTINUE TO delete the item and return the updated cart correctly.
3.3 WHEN a product has no primary image, THEN the system SHALL CONTINUE TO return `null` for `imageUrl` without throwing an error.

---

### Bug 5: Missing Category Name in Top Products Report

**Bug Condition C(X):** An admin requests the top products report for any date range.

#### Current Behavior (Defect)

1.1 WHEN an admin calls `GET /admin/reports/top-products`, THEN the system returns `TopProduct` objects that do not include a `categoryName` field, but the admin reports page expects `categoryName` to display category information alongside each product.

#### Expected Behavior (Correct)

2.1 WHEN an admin calls `GET /admin/reports/top-products`, THEN the system SHALL include `categoryName` in each `TopProduct` result by joining the product's category data in the Prisma query and mapping it into the response.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN an admin requests the revenue report, THEN the system SHALL CONTINUE TO return revenue grouped by day correctly.
3.2 WHEN an admin requests the summary report, THEN the system SHALL CONTINUE TO return total orders, revenue, new users, and average order value correctly.
3.3 WHEN a product has no category assigned, THEN the system SHALL CONTINUE TO return the product in the top products list with `categoryName` as `null` or an empty string without throwing an error.

---

### Bug 6: Payment Service — No Rollback on Stock Reduction Failure

**Bug Condition C(X):** A payment is processed and the mock payment gateway returns a failure status, OR an error occurs after stock has already been reduced.

#### Current Behavior (Defect)

1.1 WHEN `processPayment` is called and the mock payment gateway returns a non-success status, THEN the system throws an error but does not roll back any stock reductions that may have already occurred, leaving stock counts permanently decremented for a failed order.
1.2 WHEN `processPayment` reduces stock for multiple items sequentially and an error occurs mid-loop, THEN the system leaves partial stock reductions in place with no compensation mechanism.

#### Expected Behavior (Correct)

2.1 WHEN `processPayment` is called and the payment gateway returns a failure, THEN the system SHALL NOT reduce stock for any product — stock reduction SHALL only occur after payment is confirmed as successful.
2.2 WHEN `processPayment` reduces stock and an unexpected error occurs, THEN the system SHALL ensure all stock changes are atomic (wrapped in a database transaction) so that either all reductions succeed or none are applied.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN `processPayment` is called and the payment gateway returns success, THEN the system SHALL CONTINUE TO reduce stock for all ordered items, update the order status to `paid`, update the payment record, and clear the user's cart.
3.2 WHEN an order is not in `pending` status, THEN the system SHALL CONTINUE TO reject the payment attempt with an appropriate error.

---

### Bug 7: Decimal Type Handling Inconsistency

**Bug Condition C(X):** An order or order item involves a monetary value (`totalAmount`, `unitPrice`) that is a Prisma `Decimal` type.

#### Current Behavior (Defect)

1.1 WHEN `totalAmount` or `unitPrice` (Prisma `Decimal` type) is converted using `Number()`, THEN the system may lose precision for large monetary values (e.g., values exceeding JavaScript's safe integer range), producing incorrect totals or prices in the response.
1.2 WHEN `Decimal` values are used in arithmetic operations without consistent conversion, THEN the system produces inconsistent results depending on which code path is executed.

#### Expected Behavior (Correct)

2.1 WHEN `totalAmount` or `unitPrice` is serialized in any API response, THEN the system SHALL consistently convert Prisma `Decimal` values to a fixed-precision numeric representation (e.g., using `.toFixed(2)` or a dedicated currency utility) to prevent precision loss.
2.2 WHEN arithmetic is performed on monetary values, THEN the system SHALL use a consistent strategy (e.g., always convert to `Number` at the boundary, or use a decimal library) so that all monetary calculations produce the same result regardless of code path.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN an order is created with a standard monetary value, THEN the system SHALL CONTINUE TO store and return the correct total amount.
3.2 WHEN order items are listed, THEN the system SHALL CONTINUE TO return the correct unit price for each item.

---

### Bug 8: Inconsistent Error Throwing in Auth Service

**Bug Condition C(X):** An authentication operation fails (e.g., duplicate email on register, wrong password on login, locked account, user not found).

#### Current Behavior (Defect)

1.1 WHEN `AuthService` encounters an error condition (e.g., email already exists, invalid credentials, account locked, user not found), THEN the system throws a plain JavaScript object `{ statusCode, message }` instead of an `Error` instance or `AppError`, which may not be handled correctly by Express error middleware that checks `instanceof Error`.
1.2 WHEN the error middleware receives a plain object (not an `Error` instance), THEN the system may fail to extract the status code and message correctly, potentially returning a generic 500 error instead of the intended 4xx response.

#### Expected Behavior (Correct)

2.1 WHEN `AuthService` encounters an error condition, THEN the system SHALL throw a proper `Error` instance (or a custom `AppError` class that extends `Error`) with `statusCode` and `message` properties, ensuring consistent handling by Express error middleware.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN a user registers with a valid, unique email, THEN the system SHALL CONTINUE TO create the account and return a JWT token.
3.2 WHEN a user logs in with correct credentials and an active account, THEN the system SHALL CONTINUE TO return a JWT token and user info.
3.3 WHEN a user changes their password with the correct old password, THEN the system SHALL CONTINUE TO update the password hash successfully.

---

### Bug 9: Date Handling in Reports — Missing End of Day

**Bug Condition C(X):** An admin requests a report with an `endDate` query parameter in `YYYY-MM-DD` format.

#### Current Behavior (Defect)

1.1 WHEN an admin calls a reports endpoint with `endDate=2024-01-31`, THEN the system creates `new Date("2024-01-31")` which resolves to `2024-01-31T00:00:00.000Z` (midnight, start of day), causing all orders created on January 31st after midnight UTC to be excluded from the report.

**Note:** After reviewing the actual `reports.controller.ts` code, the controller already calls `end.setHours(23, 59, 59, 999)` after parsing the date. This means Bug 9 as originally described is already partially addressed in the controller. However, the issue remains when `endDate` is provided as a full ISO timestamp (e.g., `2024-01-31T00:00:00Z`) — in that case `setHours` still sets local hours, which may differ from UTC. The bug condition is therefore:

1.1 WHEN an admin calls a reports endpoint with `endDate` as a date-only string (e.g., `2024-01-31`) and the server timezone differs from UTC, THEN the system may still exclude orders from the last day due to timezone offset when comparing against UTC-stored `createdAt` values.
1.2 WHEN an admin calls a reports endpoint with `endDate` as a full ISO timestamp already at midnight UTC, THEN `setHours(23, 59, 59, 999)` sets local time rather than UTC time, potentially causing off-by-one day errors in non-UTC server environments.

#### Expected Behavior (Correct)

2.1 WHEN an admin calls a reports endpoint with any valid `endDate` value, THEN the system SHALL normalize the end date to the end of that calendar day in UTC (`23:59:59.999Z`) so that all orders created on that day are included in the report regardless of server timezone.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN an admin calls a reports endpoint with a valid `startDate` and `endDate`, THEN the system SHALL CONTINUE TO return only orders with status `paid` or `delivered` within the date range.
3.2 WHEN an admin calls a reports endpoint with an invalid date format, THEN the system SHALL CONTINUE TO return a 400 error.

---

### Bug 10: Admin Middleware Redundant Check

**Bug Condition C(X):** The `adminMiddleware` function is invoked as Express middleware.

#### Current Behavior (Defect)

1.1 WHEN `adminMiddleware` is called, THEN the system evaluates `if (!req || !req.user)` — the `!req` check is always `false` because Express always passes a valid `req` object to middleware, making the check misleading and potentially masking the real intent of verifying only `req.user`.

#### Expected Behavior (Correct)

2.1 WHEN `adminMiddleware` is called, THEN the system SHALL check only `if (!req.user)` to determine whether authentication has been applied, removing the redundant `!req` check that can never be true in an Express middleware context.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN an authenticated admin user makes a request, THEN the system SHALL CONTINUE TO call `next()` and allow the request to proceed.
3.2 WHEN an authenticated non-admin user makes a request, THEN the system SHALL CONTINUE TO return a 403 Forbidden response.
3.3 WHEN an unauthenticated user makes a request (no `req.user`), THEN the system SHALL CONTINUE TO return a 401 Unauthorized response.

---

### Bug 11: Hardcoded IP in Mobile App

**Bug Condition C(X):** The mobile app is run on a device or network where the backend is not at IP `192.168.50.133`.

#### Current Behavior (Defect)

1.1 WHEN the mobile app is run on a network where the backend server is not at `192.168.50.133`, THEN the system uses the hardcoded default IP and fails to connect to the backend, showing network errors to the user.
1.2 WHEN `EXPO_PUBLIC_BACKEND_IP` environment variable is not set, THEN the system falls back to the hardcoded IP `192.168.50.133` which is specific to one developer's machine and will not work in any other environment.

#### Expected Behavior (Correct)

2.1 WHEN `EXPO_PUBLIC_BACKEND_IP` is not set, THEN the system SHALL use a safe, environment-agnostic default (e.g., `localhost` for iOS simulator, `10.0.2.2` for Android emulator) or prompt the user/developer to configure the IP, rather than silently using a hardcoded machine-specific IP.
2.2 WHEN `EXPO_PUBLIC_BACKEND_IP` is set via environment variable, THEN the system SHALL use that value as the backend IP, allowing the app to connect to any backend host without code changes.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN the app is running on an Android emulator, THEN the system SHALL CONTINUE TO use `10.0.2.2` as the backend host.
3.2 WHEN the app is running on an iOS simulator with `localhost` configured, THEN the system SHALL CONTINUE TO use `localhost` as the backend host.
3.3 WHEN a valid JWT token is stored, THEN the system SHALL CONTINUE TO attach it to all API requests via the Authorization header.

---

### Bug 12: Missing Error Handling for Image Loading in Mobile

**Bug Condition C(X):** A product image fails to load in the `ProductCard` component (e.g., broken URL, network error, missing image).

#### Current Behavior (Defect)

1.1 WHEN a product image URL is invalid or the image fails to load, THEN the system renders a broken/blank image area with no fallback, providing no visual feedback to the user that the image is unavailable.

#### Expected Behavior (Correct)

2.1 WHEN a product image fails to load, THEN the system SHALL display a placeholder image (e.g., a local fallback asset or a styled placeholder view) so the product card remains visually coherent.
2.2 WHEN a product has no image URL (`product.images` is empty or undefined), THEN the system SHALL display the same placeholder image instead of attempting to load an invalid URI.

#### Unchanged Behavior (Regression Prevention)

3.1 WHEN a product image loads successfully, THEN the system SHALL CONTINUE TO display the image normally without any placeholder overlay.
3.2 WHEN a product is out of stock, THEN the system SHALL CONTINUE TO show the out-of-stock overlay on top of the image (or placeholder).
3.3 WHEN a user taps the product card, THEN the system SHALL CONTINUE TO navigate to the product detail page regardless of image load state.

---

## Bug Condition Summary

The following pseudocode formalizes the bug conditions and properties for each bug:

```pascal
// Bug 1 & 2: API Response Format Mismatch
FUNCTION isBugCondition_B1(X)
  INPUT: X = API response from GET /admin/products
  RETURN X.data.items = undefined AND X.data.products != undefined
END FUNCTION

FUNCTION isBugCondition_B2(X)
  INPUT: X = API response from GET /admin/orders
  RETURN X.data.items = undefined AND X.data.orders != undefined
END FUNCTION

// Fix Checking
FOR ALL X WHERE isBugCondition_B1(X) OR isBugCondition_B2(X) DO
  result ← adminApi'(X)
  ASSERT result.data.items IS array
  ASSERT result.data.total IS number
  ASSERT result.data.page IS number
  ASSERT result.data.totalPages IS number
END FOR

// Preservation Checking
FOR ALL X WHERE NOT isBugCondition_B1(X) AND NOT isBugCondition_B2(X) DO
  ASSERT adminApi(X) = adminApi'(X)
END FOR


// Bug 3: Routing Conflict
FUNCTION isBugCondition_B3(X)
  INPUT: X = HTTP request to orders router
  RETURN X.mountPath = "/api/v1/admin/orders" AND X.path = "/admin/list"
END FUNCTION

FOR ALL X WHERE isBugCondition_B3(X) DO
  result ← ordersRouter'(X)
  ASSERT result.statusCode != 404
  ASSERT result.handler = adminListOrders
END FOR


// Bug 4: Cart Images Missing
FUNCTION isBugCondition_B4(X)
  INPUT: X = cart response for a user with items
  RETURN EXISTS item IN X.items WHERE item.product.imageUrl = undefined
END FUNCTION

FOR ALL X WHERE isBugCondition_B4(X) DO
  result ← getCart'(X.userId)
  ASSERT FOR ALL item IN result.items: item.product.imageUrl IS string OR null
END FOR


// Bug 5: Missing categoryName in Top Products
FUNCTION isBugCondition_B5(X)
  INPUT: X = top products report response
  RETURN EXISTS product IN X WHERE product.categoryName = undefined
END FUNCTION

FOR ALL X WHERE isBugCondition_B5(X) DO
  result ← getTopProducts'(X.startDate, X.endDate)
  ASSERT FOR ALL product IN result: product.categoryName IS string OR null
END FOR


// Bug 6: No Rollback on Payment Failure
FUNCTION isBugCondition_B6(X)
  INPUT: X = payment processing attempt
  RETURN X.paymentGatewayResult.status != "success"
END FUNCTION

FOR ALL X WHERE isBugCondition_B6(X) DO
  stockBefore ← getStockLevels(X.order.items)
  processPayment'(X.userId, X.orderId)  // throws error
  stockAfter ← getStockLevels(X.order.items)
  ASSERT stockBefore = stockAfter  // no stock was reduced
END FOR


// Bug 8: Plain Object Errors in Auth Service
FUNCTION isBugCondition_B8(X)
  INPUT: X = auth service error
  RETURN X instanceof Error = false AND X.statusCode != undefined
END FUNCTION

FOR ALL X WHERE isBugCondition_B8(X) DO
  error ← authService'(X.operation, X.input)
  ASSERT error instanceof Error = true
  ASSERT error.statusCode IS number
END FOR


// Bug 11: Hardcoded IP
FUNCTION isBugCondition_B11(X)
  INPUT: X = mobile app environment
  RETURN X.EXPO_PUBLIC_BACKEND_IP = undefined AND X.network != "192.168.50.133 network"
END FUNCTION

FOR ALL X WHERE isBugCondition_B11(X) DO
  url ← getApiUrl'(X)
  ASSERT url DOES NOT contain "192.168.50.133"
END FOR

// Preservation Checking for all bugs
FOR ALL X WHERE NOT isBugCondition(X) DO
  ASSERT F(X) = F'(X)
END FOR
```
