# Implementation Plan

- [x] 1. Write bug condition exploration tests (BEFORE implementing any fix)
  - **Property 1: Bug Condition** - Routing Conflict, Missing categoryName, Non-Atomic Payment, Decimal Precision, Plain Object Errors, Local Date Normalization, Dead Code Check, Hardcoded IP, Missing Image Fallback
  - **CRITICAL**: These tests MUST FAIL on unfixed code — failure confirms each bug exists
  - **DO NOT attempt to fix the tests or the code when they fail**
  - **GOAL**: Surface counterexamples that demonstrate each bug exists
  - Write a test for Bug 3: mount the shared orders router at `/api/v1/admin/orders` and assert `GET /` returns admin list (all orders) — expect FAILURE (user orders returned instead)
  - Write a test for Bug 5: call `getTopProducts()` and assert every result has a `categoryName` field — expect FAILURE (`categoryName` is `undefined`)
  - Write a test for Bug 6: mock payment gateway to succeed, then force a DB error mid-loop; assert stock levels are unchanged — expect FAILURE (partial stock reduction persists)
  - Write a test for Bug 7: call `toNumber` with a Prisma-like Decimal object (e.g., `{ toString: () => '99999999.99' }`) and assert result equals `99999999.99` — expect FAILURE (`Number()` path used instead)
  - Write a test for Bug 8: call `authService.register()` with a duplicate email and assert the thrown error `instanceof Error === true` — expect FAILURE (plain object thrown)
  - Write a test for Bug 9: call the date normalizer with `endDate='2024-01-31'` and assert the resulting Date equals `2024-01-31T23:59:59.999Z` — expect FAILURE (local timezone offset applied)
  - Write a test for Bug 10: call `adminMiddleware` with a valid `req` object where `req.user` is undefined and assert it returns 401 — this test PASSES on unfixed code (behavior is correct, only dead code differs); document that the test validates behavior, not the dead code itself
  - Write a test for Bug 11: call `getDefaultIP()` on Android platform and assert result is `'10.0.2.2'`, not `'192.168.50.133'` — expect FAILURE (hardcoded IP returned)
  - Write a test for Bug 12: render `ProductCard` with a broken image URL and assert a placeholder view is shown — expect FAILURE (blank/broken image shown)
  - Run all tests on UNFIXED code
  - **EXPECTED OUTCOME**: Tests for Bugs 3, 5, 6, 7, 8, 9, 11, 12 FAIL (confirms bugs exist); Bug 10 test PASSES (behavior already correct)
  - Document counterexamples found for each failing test
  - Mark task complete when tests are written, run, and failures are documented
  - _Requirements: 1.1 (Bug 3), 1.1 (Bug 5), 1.1–1.2 (Bug 6), 1.1–1.2 (Bug 7), 1.1–1.2 (Bug 8), 1.1–1.2 (Bug 9), 1.1 (Bug 10), 1.1–1.2 (Bug 11), 1.1 (Bug 12)_

- [x] 2. Write preservation property tests (BEFORE implementing any fix)
  - **Property 2: Preservation** - Existing Correct Behavior Across All Fixed Modules
  - **IMPORTANT**: Follow observation-first methodology — run UNFIXED code with non-buggy inputs and record actual outputs
  - Observe: `GET /api/v1/orders` (user route) returns the requesting user's own orders correctly
  - Observe: `PUT /api/v1/admin/orders/:id/status` updates order status correctly
  - Observe: `getRevenue()` and `getSummary()` return correct aggregated data
  - Observe: `processPayment()` with a successful gateway call and no DB errors completes fully (order paid, stock reduced, cart cleared)
  - Observe: `authService.register()` with a unique email creates the account and returns a JWT
  - Observe: `authService.login()` with correct credentials returns a JWT and user info
  - Observe: `ProductCard` renders correctly when image loads successfully
  - Observe: `ProductCard` shows out-of-stock overlay when product is out of stock
  - Write property-based tests capturing these observed behaviors:
    - For all valid user order requests: response contains only that user's orders
    - For all successful payment flows: order status becomes `paid`, stock decrements by ordered quantity, cart is cleared
    - For all auth operations with valid inputs: correct JWT and user data returned
    - For all `ProductCard` renders with valid image: image is displayed, not placeholder
  - Verify all preservation tests PASS on UNFIXED code
  - **EXPECTED OUTCOME**: All preservation tests PASS (confirms baseline behavior to preserve)
  - Mark task complete when tests are written, run, and passing on unfixed code
  - _Requirements: 3.1–3.2 (Bug 3), 3.1–3.3 (Bug 5), 3.1–3.2 (Bug 6), 3.1–3.2 (Bug 7), 3.1–3.3 (Bug 8), 3.1–3.2 (Bug 9), 3.1–3.3 (Bug 10), 3.1–3.3 (Bug 11), 3.1–3.3 (Bug 12)_

- [x] 3. Fix Bug 3 — Orders Router Routing Conflict

  - [x] 3.1 Create `toystore-backend/src/modules/orders/admin-orders.router.ts`
    - Create a new dedicated admin orders router
    - Register `GET /` → `authMiddleware`, `adminMiddleware`, `ordersController.adminListOrders`
    - Register `PUT /:id/status` → `authMiddleware`, `adminMiddleware`, `ordersController.updateOrderStatus`
    - Export as `adminOrdersRouter`
    - _Bug_Condition: isBugCondition_B3(X) where X.mountPath = "/api/v1/admin/orders" AND router has duplicate GET "/" handlers_
    - _Expected_Behavior: GET /api/v1/admin/orders routes to adminListOrders; GET /api/v1/orders routes to getUserOrders_
    - _Preservation: User GET /api/v1/orders and PUT /api/v1/admin/orders/:id/status continue to work_
    - _Requirements: 2.1, 2.2, 3.1, 3.2_

  - [x] 3.2 Update `toystore-backend/src/modules/orders/orders.router.ts`
    - Remove the duplicate `router.get('/', authMiddleware, adminMiddleware, ...)` registration
    - Remove the unreachable `router.get('/admin/list', ...)` route
    - Keep only user routes: `POST /`, `GET /`, `GET /:id`, `PATCH /:id/cancel`
    - _Requirements: 2.1, 2.2_

  - [x] 3.3 Update `toystore-backend/src/app.ts`
    - Import `adminOrdersRouter` from `./modules/orders/admin-orders.router`
    - Replace `app.use('/api/v1/admin/orders', ordersRouter)` with `app.use('/api/v1/admin/orders', adminOrdersRouter)`
    - Keep `app.use('/api/v1/orders', ordersRouter)` unchanged
    - _Requirements: 2.1, 2.2_

  - [x] 3.4 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Admin Orders Route Returns All Orders
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 3 exploration test: `GET /api/v1/admin/orders` now routes to `adminListOrders`
    - **EXPECTED OUTCOME**: Test PASSES (confirms routing conflict is fixed)
    - _Requirements: 2.1, 2.2_

  - [x] 3.5 Verify preservation tests still pass
    - **Property 2: Preservation** - User Orders and Status Update Unaffected
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm `GET /api/v1/orders` still returns user's own orders
    - Confirm `PUT /api/v1/admin/orders/:id/status` still updates order status
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 4. Fix Bug 5 — Missing categoryName in Top Products Report

  - [x] 4.1 Update `TopProduct` interface in `toystore-backend/src/modules/reports/reports.service.ts`
    - Add `categoryName: string | null` field to the `TopProduct` interface
    - _Bug_Condition: isBugCondition_B5(X) where product.categoryName = undefined AND product HAS a category_
    - _Expected_Behavior: every TopProduct result includes categoryName as string or null_
    - _Preservation: getRevenue() and getSummary() continue to return correct data; products without category return null_
    - _Requirements: 2.1, 3.1, 3.2, 3.3_

  - [x] 4.2 Add category join to Prisma query in `getTopProducts()`
    - In the `include.product.select` block, add `category: { select: { name: true } }`
    - _Requirements: 2.1_

  - [x] 4.3 Map `categoryName` in `productMap.set()` and update logic
    - In the initial `productMap.set()` call, add `categoryName: item.product.category?.name ?? null`
    - Confirm the `if (existing)` branch does not need to update `categoryName` (already set on first encounter)
    - _Requirements: 2.1, 3.3_

  - [x] 4.4 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Top Products Include categoryName
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 5 exploration test: every `TopProduct` result now has a `categoryName` field
    - **EXPECTED OUTCOME**: Test PASSES (confirms categoryName is included)
    - _Requirements: 2.1_

  - [x] 4.5 Verify preservation tests still pass
    - **Property 2: Preservation** - Revenue and Summary Reports Unaffected
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm `getRevenue()` and `getSummary()` still return correct aggregated data
    - Confirm products without a category return `categoryName: null` without error
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 5. Fix Bug 6 — Wrap Payment Processing in a Prisma Transaction

  - [x] 5.1 Refactor `processPayment` in `toystore-backend/src/modules/payment/payment.service.ts`
    - Ensure payment gateway call (`processMockPayment`) happens BEFORE any DB writes
    - Wrap `payment.upsert`, `order.update`, and the stock reduction loop in a single `db.$transaction(async (tx) => { ... })` block
    - Replace read-modify-write stock reduction (`stockQuantity - item.quantity`) with Prisma atomic decrement (`{ decrement: item.quantity }`)
    - Keep `cartService.clearCart(userId)` outside the transaction (non-critical, separate concern)
    - _Bug_Condition: isBugCondition_B6(X) where payment gateway fails OR error occurs mid stock-reduction loop_
    - _Expected_Behavior: on any failure, all DB writes are rolled back atomically; stock levels unchanged_
    - _Preservation: successful payment flow still updates order to paid, decrements stock, clears cart_
    - _Requirements: 2.1, 2.2, 3.1, 3.2_

  - [x] 5.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Payment Failure Leaves Stock Unchanged
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 6 exploration test: force DB error mid-loop; assert stock levels are unchanged
    - **EXPECTED OUTCOME**: Test PASSES (confirms atomicity is enforced)
    - _Requirements: 2.1, 2.2_

  - [x] 5.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Successful Payment Flow Unaffected
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm successful payment still results in order `paid`, stock decremented, cart cleared
    - Confirm pending-status check still rejects non-pending orders
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 6. Fix Bug 7 — Create toNumber Utility for Decimal Handling

  - [x] 6.1 Create `toystore-backend/src/utils/decimal.ts`
    - Create the file with an exported `toNumber(value: any): number` function
    - Implementation: `if (value === null || value === undefined) return 0; return parseFloat(value.toString());`
    - Add JSDoc comment explaining the purpose (safe Prisma Decimal → JS number conversion)
    - _Bug_Condition: isBugCondition_B7(X) where Decimal conversion uses Number() risking precision loss_
    - _Expected_Behavior: toNumber(decimal) returns parseFloat(decimal.toString()) for all Decimal inputs_
    - _Preservation: all monetary values in API responses remain numerically correct_
    - _Requirements: 2.1, 2.2, 3.1, 3.2_

  - [x] 6.2 Update `toystore-backend/src/modules/orders/orders.service.ts`
    - Import `toNumber` from `../../utils/decimal`
    - Replace `Number(order.totalAmount)` with `toNumber(order.totalAmount)` in `formatOrderResponse`
    - Replace `Number(item.unitPrice)` with `toNumber(item.unitPrice)` in `formatOrderResponse`
    - _Requirements: 2.1, 2.2_

  - [x] 6.3 Update `toystore-backend/src/modules/reports/reports.service.ts`
    - Import `toNumber` from `../../utils/decimal`
    - Replace `Number(order.totalAmount)` with `toNumber(order.totalAmount)` in `getRevenue`
    - Replace `Number(item.unitPrice)` with `toNumber(item.unitPrice)` in `getTopProducts`
    - _Requirements: 2.1, 2.2_

  - [x] 6.4 Update `toystore-backend/src/modules/payment/payment.service.ts`
    - Import `toNumber` from `../../utils/decimal`
    - Replace `Number(order.totalAmount)` with `toNumber(order.totalAmount)` in `processPayment`
    - _Requirements: 2.1, 2.2_

  - [x] 6.5 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - toNumber Preserves Decimal Precision
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 7 exploration test: `toNumber({ toString: () => '99999999.99' })` returns `99999999.99`
    - **EXPECTED OUTCOME**: Test PASSES (confirms toNumber utility works correctly)
    - _Requirements: 2.1, 2.2_

  - [x] 6.6 Verify preservation tests still pass
    - **Property 2: Preservation** - Monetary Values in Responses Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm order `totalAmount` and item `unitPrice` values in API responses are numerically unchanged
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 7. Fix Bug 8 — Auth Service Throws AppError Instead of Plain Objects

  - [x] 7.1 Update `toystore-backend/src/modules/auth/auth.service.ts`
    - Add import: `import { AppError } from '../../middleware/error.middleware';`
    - In `register()`: replace `throw { statusCode: 409, message: '...' }` with `throw new AppError('Email da duoc su dung', 409)`
    - In `login()` wrong credentials: replace plain object throw with `throw new AppError('Email hoac mat khau khong dung', 401)`
    - In `login()` locked account: replace plain object throw with `throw new AppError('Tai khoan cua ban da bi khoa', 403)`
    - In `getMe()` user not found: replace plain object throw with `throw new AppError('Nguoi dung khong ton tai', 404)`
    - In `changePassword()` user not found: replace plain object throw with `throw new AppError('Nguoi dung khong ton tai', 404)`
    - In `changePassword()` wrong old password: replace plain object throw with `throw new AppError('Mat khau hien tai khong dung', 401)`
    - _Bug_Condition: isBugCondition_B8(X) where thrown error instanceof Error = false AND typeof X = "object"_
    - _Expected_Behavior: all auth errors are AppError instances with correct statusCode and message_
    - _Preservation: valid register/login/changePassword operations continue to succeed_
    - _Requirements: 2.1, 3.1, 3.2, 3.3_

  - [x] 7.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Auth Errors Are AppError Instances
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 8 exploration test: duplicate email register throws error where `instanceof Error === true`
    - **EXPECTED OUTCOME**: Test PASSES (confirms AppError is thrown)
    - _Requirements: 2.1_

  - [x] 7.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Valid Auth Operations Unaffected
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm valid register, login, and changePassword operations still succeed
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 8. Fix Bug 9 — UTC Date Normalization in Reports Controller

  - [x] 8.1 Update `toystore-backend/src/modules/reports/reports.controller.ts`
    - In `getRevenue()`, `getTopProducts()`, and `getSummary()`:
      - Replace `end.setHours(23, 59, 59, 999)` with UTC-explicit construction: extract date part via `.split('T')[0]`, then `new Date(\`${datePart}T23:59:59.999Z\`)`
      - Apply the same UTC normalization to `startDate`: `new Date(\`${startPart}T00:00:00.000Z\`)`
    - _Bug_Condition: isBugCondition_B9(X) where endDate provided AND server timezone != UTC AND setHours sets LOCAL time_
    - _Expected_Behavior: end date normalized to 23:59:59.999Z UTC regardless of server timezone_
    - _Preservation: reports with valid date ranges continue to return correct paid/delivered orders_
    - _Requirements: 2.1, 3.1, 3.2_

  - [x] 8.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - End Date Normalized to UTC End of Day
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 9 exploration test: `endDate='2024-01-31'` produces `2024-01-31T23:59:59.999Z`
    - **EXPECTED OUTCOME**: Test PASSES (confirms UTC normalization is correct)
    - _Requirements: 2.1_

  - [x] 8.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Report Date Filtering Unaffected for Valid Ranges
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm reports with valid `startDate`/`endDate` still return only `paid`/`delivered` orders in range
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 9. Fix Bug 10 — Remove Redundant !req Check in Admin Middleware

  - [x] 9.1 Update `toystore-backend/src/middleware/admin.middleware.ts`
    - Change `if (!req || !req.user)` to `if (!req.user)`
    - No other changes needed — behavior is identical for all valid Express invocations
    - _Bug_Condition: isBugCondition_B10(X) where condition evaluates "!req" which is ALWAYS false_
    - _Expected_Behavior: middleware checks only !req.user; dead code removed_
    - _Preservation: authenticated admin proceeds, non-admin gets 403, unauthenticated gets 401_
    - _Requirements: 2.1, 3.1, 3.2, 3.3_

  - [x] 9.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Admin Middleware Uses Clean Condition
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 10 exploration test: confirm `!req` dead code is removed; behavior test still passes
    - **EXPECTED OUTCOME**: Test PASSES (confirms dead code removed, behavior preserved)
    - _Requirements: 2.1_

  - [x] 9.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Admin Middleware Behavior Unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm authenticated admin still proceeds (`next()` called)
    - Confirm non-admin still gets 403, unauthenticated still gets 401
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 10. Fix Bug 11 — Replace Hardcoded IP in Mobile App

  - [x] 10.1 Update `toystore-mobile/src/api/client.ts`
    - Add a `getDefaultIP()` function that returns `'10.0.2.2'` for Android and `'localhost'` for iOS/web
    - Replace `const DEFAULT_IP = '192.168.50.133'` with `const DEFAULT_IP = getDefaultIP()`
    - Keep `getBackendIP()` and `getApiUrl()` logic unchanged — they already handle the cases correctly
    - _Bug_Condition: isBugCondition_B11(X) where EXPO_PUBLIC_BACKEND_IP = undefined AND DEFAULT_IP = "192.168.50.133"_
    - _Expected_Behavior: when env var not set, DEFAULT_IP is platform-appropriate (10.0.2.2 or localhost)_
    - _Preservation: Android emulator uses 10.0.2.2, iOS simulator uses localhost, env var override still works_
    - _Requirements: 2.1, 2.2, 3.1, 3.2, 3.3_

  - [x] 10.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Default IP Is Platform-Appropriate
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 11 exploration test: `getDefaultIP()` on Android returns `'10.0.2.2'`, not `'192.168.50.133'`
    - **EXPECTED OUTCOME**: Test PASSES (confirms hardcoded IP is removed)
    - _Requirements: 2.1, 2.2_

  - [x] 10.3 Verify preservation tests still pass
    - **Property 2: Preservation** - API URL Construction Unaffected
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm Android emulator still uses `10.0.2.2`, iOS simulator still uses `localhost`
    - Confirm `EXPO_PUBLIC_BACKEND_IP` env var override still takes precedence
    - Confirm JWT token is still attached to all API requests
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 11. Fix Bug 12 — Add Image Error Handling in ProductCard

  - [x] 11.1 Update `toystore-mobile/src/components/ProductCard.tsx`
    - Import `useState` from React (if not already imported)
    - Add `const [imageError, setImageError] = useState(false)` state inside the component
    - Replace the single `imageUrl` constant with:
      - `const imageUrl = product.images?.[0]?.imageUrl;`
      - `const hasValidImage = imageUrl && !imageError;`
    - Replace the `<Image>` element with a conditional render:
      - When `hasValidImage`: render `<Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover" onError={() => setImageError(true)} />`
      - Otherwise: render a `<View style={[styles.image, styles.imagePlaceholder]}>` containing `<Text style={styles.imagePlaceholderText}>🧸</Text>`
    - Add `imagePlaceholder` and `imagePlaceholderText` to the StyleSheet
    - _Bug_Condition: isBugCondition_B12(X) where product.images is empty OR imageUrl is invalid AND no onError handler_
    - _Expected_Behavior: broken/missing image shows placeholder view; valid image shows normally_
    - _Preservation: valid images still display; out-of-stock overlay still shows; tap navigation still works_
    - _Requirements: 2.1, 2.2, 3.1, 3.2, 3.3_

  - [x] 11.2 Verify bug condition exploration test now passes
    - **Property 1: Expected Behavior** - Broken Image Shows Placeholder
    - **IMPORTANT**: Re-run the SAME test from task 1 — do NOT write a new test
    - Run the Bug 12 exploration test: render `ProductCard` with broken URL; assert placeholder view is shown
    - **EXPECTED OUTCOME**: Test PASSES (confirms image error handling works)
    - _Requirements: 2.1, 2.2_

  - [x] 11.3 Verify preservation tests still pass
    - **Property 2: Preservation** - Valid Image and Card Behavior Unaffected
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests
    - Confirm valid image still renders the `<Image>` component (not placeholder)
    - Confirm out-of-stock overlay still appears when product is out of stock
    - Confirm tapping the card still navigates to product detail
    - **EXPECTED OUTCOME**: Tests PASS (confirms no regressions)

- [x] 12. Checkpoint — Ensure All Tests Pass
  - Run the full test suite: `cd toystore-backend && npx jest --runInBand`
  - Run mobile component tests if configured
  - Confirm all exploration tests (Property 1) now PASS after their respective fixes
  - Confirm all preservation tests (Property 2) still PASS
  - Confirm no TypeScript compilation errors: `cd toystore-backend && npx tsc --noEmit`
  - Confirm no TypeScript compilation errors in mobile: `cd toystore-mobile && npx tsc --noEmit`
  - Ensure all tests pass; ask the user if questions arise
