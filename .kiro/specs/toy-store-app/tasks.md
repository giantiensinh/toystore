# Implementation Plan: ToyStore App

## Tổng quan

Kế hoạch triển khai ToyStore theo kiến trúc 3-tier: Backend (Node.js + Express + Prisma + PostgreSQL), Mobile App (React Native + Expo) và Admin App (React Web + Vite + Ant Design). Các task được sắp xếp theo thứ tự phụ thuộc: Backend trước, sau đó Mobile App và Admin App song song.

---

## Tasks

- [x] 1. Khởi tạo dự án Backend và cấu hình môi trường
  - Tạo `docker-compose.yml` ở root workspace để chạy PostgreSQL 16 qua Docker (port 5432, database `toystore`, user `postgres`, password `postgres`)
  - Tạo thư mục `toystore-backend/`, khởi tạo `package.json` với Node.js 20.x
  - Cài đặt dependencies: `express@4.x`, `prisma@5.x`, `@prisma/client`, `jsonwebtoken@9.x`, `bcryptjs@2.x`, `multer@1.x`, `zod@3.x`, `morgan@1.x`, `cors@2.x`
  - Cài đặt devDependencies: `typescript`, `ts-node`, `@types/express`, `@types/node`, `@types/jsonwebtoken`, `@types/bcryptjs`, `@types/multer`, `@types/morgan`, `@types/cors`
  - Tạo `tsconfig.json`, cấu hình `src/config/env.ts` để load biến môi trường
  - Tạo file `.env` với các biến: `DATABASE_URL=postgresql://postgres:postgres@localhost:5432/toystore`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `PORT=3000`, `UPLOAD_DIR=./uploads`, `MAX_FILE_SIZE=5242880`, `MOCK_PAYMENT_DELAY=1500`
  - Tạo `src/app.ts` với Express app, đăng ký middleware `cors`, `morgan`, `express.json()`
  - _Requirements: 14.1, 14.3, 14.6_

- [x] 2. Thiết kế Prisma Schema và Database Migration
  - Tạo `prisma/schema.prisma` với đầy đủ 9 models: `User`, `Category`, `Product`, `ProductImage`, `Cart`, `CartItem`, `Order`, `OrderItem`, `Payment`
  - Định nghĩa đúng các quan hệ, constraints và default values theo design
  - Chạy `prisma migrate dev --name init` để tạo migration đầu tiên
  - Tạo `src/config/database.ts` export Prisma Client singleton
  - Tạo seed script `prisma/seed.ts` với dữ liệu mẫu: 1 admin, 3 categories, 10 products
  - _Requirements: 10.2, 10.3, 10.4_

- [x] 3. Implement middleware và utilities dùng chung
  - Tạo `src/utils/response.ts` với helper `sendSuccess(res, data, message)` và `sendError(res, status, message)` theo format `{ success, data, message }`
  - Tạo `src/middleware/error.middleware.ts` — global error handler, log lỗi 4xx/5xx với timestamp, endpoint, method, status code
  - Tạo `src/middleware/auth.middleware.ts` — verify JWT, gắn `req.user` vào request
  - Tạo `src/middleware/admin.middleware.ts` — kiểm tra `req.user.role === "admin"`, trả 403 nếu không phải
  - _Requirements: 14.1, 14.2, 14.3, 14.5, 14.6_

- [x] 4. Implement Auth Module (Backend)
  - [x] 4.1 Implement Auth Service và Controller
    - Tạo `src/modules/auth/auth.service.ts`:
      - `register(data)`: validate email unique, hash password với `bcryptjs`, tạo User, trả JWT
      - `login(email, password)`: tìm user, `bcrypt.compare`, kiểm tra status `locked`, tạo JWT 7 ngày
      - `getMe(userId)`: lấy thông tin user
      - `updateMe(userId, data)`: cập nhật name, phone, address
      - `changePassword(userId, oldPwd, newPwd)`: verify old password, hash new password
    - Tạo `src/modules/auth/auth.controller.ts` gọi service, dùng response helper
    - Tạo `src/modules/auth/auth.router.ts` với 5 routes theo design section 4.1
    - Validate request body bằng Zod schemas
    - _Requirements: 1.2, 1.3, 2.1, 2.2, 8.2, 8.3, 8.4, 9.1, 12.2, 12.3, 12.4_

  - [x]* 4.2 Viết property test cho Authentication Role Isolation (P6)
    - **Property P6: Authentication Role Isolation**
    - Sinh ngẫu nhiên các request đến endpoint `/admin/*` với user role `user`
    - Kiểm tra response luôn là HTTP 403
    - **Validates: Requirements 9.2, 14.2**

- [x] 5. Implement Categories Module (Backend)
  - Tạo `src/modules/categories/` với router, controller, service
  - `GET /categories` — public, trả toàn bộ danh mục
  - `POST /categories` — admin only, tạo category mới
  - `PUT /categories/:id` — admin only, cập nhật
  - `DELETE /categories/:id` — admin only, xóa
  - Validate input với Zod
  - _Requirements: 3.1, 10.7_

- [x] 6. Implement Products Module (Backend)
  - [x] 6.1 Implement Product Service và CRUD endpoints
    - Tạo `src/modules/products/products.service.ts`:
      - `listProducts(filters)`: filter theo `categoryId`, `search` (case-insensitive), `minPrice`, `maxPrice`; phân trang `page`/`limit`; chỉ trả `isActive = true`
      - `getProduct(id)`: lấy chi tiết kèm images và category
      - `createProduct(data)`: validate giá > 0, tạo product
      - `updateProduct(id, data)`: cập nhật, validate giá > 0
      - `softDeleteProduct(id)`: set `isActive = false`
      - `uploadImage(productId, file)`: lưu file vào `uploads/`, tạo ProductImage record
    - Tạo controller và router theo design section 4.3
    - Cấu hình `multer` cho upload ảnh: chỉ chấp nhận JPEG/PNG, tối đa 5MB
    - _Requirements: 3.2, 3.3, 3.4, 4.1, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

  - [x]* 6.2 Viết unit tests cho Product Service
    - Test `listProducts` với các filter kết hợp
    - Test `createProduct` với giá âm → expect HTTP 400
    - Test `softDeleteProduct` → product vẫn tồn tại trong DB với `isActive = false`
    - _Requirements: 10.2, 10.4, 10.6_

- [x] 7. Implement Cart Module (Backend)
  - [x] 7.1 Implement Cart Service và endpoints
    - Tạo `src/modules/cart/cart.service.ts`:
      - `getCart(userId)`: lấy cart kèm items và product info
      - `addItem(userId, productId, quantity)`: nếu item đã tồn tại thì tăng quantity; kiểm tra stock, trả 400 nếu vượt tồn kho
      - `updateItem(userId, productId, quantity)`: nếu quantity = 0 thì xóa item
      - `removeItem(userId, productId)`: xóa item khỏi cart
      - `clearCart(userId)`: xóa toàn bộ items
    - Tạo controller và router theo design section 4.4
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.7_

  - [x]* 7.2 Viết property test cho Cart Total Invariant (P1)
    - **Property P1: Cart Total Invariant**
    - Sinh ngẫu nhiên danh sách CartItem với price và quantity bất kỳ
    - Kiểm tra `cart.total === Σ(item.price × item.quantity)` luôn đúng
    - **Validates: Requirements 5.5**

- [x] 8. Implement Orders Module (Backend)
  - [x] 8.1 Implement Order Service và endpoints
    - Tạo `src/modules/orders/orders.service.ts`:
      - `createOrder(userId, shippingAddress)`: lấy cart, kiểm tra tồn kho, tạo Order (status `pending`), tạo OrderItems với `unitPrice` snapshot từ `product.price` hiện tại
      - `getUserOrders(userId)`: danh sách orders của user, sort theo `createdAt` DESC
      - `getOrderDetail(userId, orderId)`: chi tiết order kèm items
      - `adminListOrders(filters)`: tất cả orders, filter theo status và khoảng thời gian
      - `updateOrderStatus(orderId, newStatus)`: validate transition hợp lệ theo luồng định nghĩa
    - Tạo controller và router theo design section 4.5
    - _Requirements: 6.3, 7.1, 7.2, 7.3, 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x]* 8.2 Viết property test cho Order Status Transition Validity (P3)
    - **Property P3: Order Status Transition Validity**
    - Sinh ngẫu nhiên cặp (currentStatus, newStatus)
    - Kiểm tra chỉ các transition hợp lệ được chấp nhận, các transition không hợp lệ trả HTTP 400
    - **Validates: Requirements 11.3, 11.4**

  - [x]* 8.3 Viết property test cho OrderItem Price Snapshot (P5)
    - **Property P5: OrderItem Price Snapshot**
    - Tạo order, sau đó cập nhật giá product
    - Kiểm tra `orderItem.unitPrice` không thay đổi sau khi product price được cập nhật
    - **Validates: Requirements 6.3**

- [x] 9. Implement Payment Module (Backend)
  - [x] 9.1 Implement Mock Payment Service và endpoint
    - Tạo `src/utils/mock-payment.ts`: hàm `processMockPayment(orderId)` — delay `MOCK_PAYMENT_DELAY` ms, tạo `transactionId = "MOCK-{timestamp}-{orderId}"`, trả về `{ transactionId, status: "success", amount }`
    - Tạo `src/modules/payment/payment.service.ts`:
      - `processPayment(userId, orderId)`: gọi mock payment, cập nhật `Payment.status = "success"`, cập nhật `Order.status = "paid"`, giảm `stockQuantity` từng product, xóa cart
    - Tạo controller và router `POST /payment/mock`
    - Implement timeout 10 giây — nếu vượt quá trả lỗi timeout
    - _Requirements: 6.2, 6.3, 6.4, 6.6, 6.7, 6.8_

  - [x]* 9.2 Viết property test cho Cart Cleared After Payment (P4)
    - **Property P4: Cart Cleared After Successful Payment**
    - Sau khi `processPayment` thành công, kiểm tra `user.cart.items` luôn rỗng
    - **Validates: Requirements 6.4**

  - [x]* 9.3 Viết property test cho Stock Non-Negative Invariant (P2)
    - **Property P2: Stock Non-Negative Invariant**
    - Sinh ngẫu nhiên nhiều checkout đồng thời với số lượng khác nhau
    - Kiểm tra `product.stockQuantity >= 0` sau mọi thao tác
    - **Validates: Requirements 6.3**

- [x] 10. Implement Reports Module (Backend)
  - Tạo `src/modules/reports/reports.service.ts`:
    - `getRevenue(startDate, endDate)`: tổng hợp doanh thu theo ngày từ Orders có status `paid`/`delivered`
    - `getTopProducts(startDate, endDate)`: top 10 sản phẩm theo tổng `quantity` trong OrderItems
    - `getSummary(startDate, endDate)`: tổng số orders, tổng doanh thu, số user mới
  - Tạo controller và router theo design section 4.7 (admin only)
  - _Requirements: 13.1, 13.3, 13.4, 13.5_

- [x] 11. Checkpoint Backend — Đảm bảo toàn bộ API hoạt động
  - Đảm bảo tất cả tests pass, ask the user if questions arise.
  - Kiểm tra tất cả routes được đăng ký trong `src/app.ts`
  - Verify response format `{ success, data, message }` nhất quán trên mọi endpoint
  - Verify error logging hoạt động cho 4xx/5xx responses

- [x] 12. Khởi tạo dự án Mobile App (React Native + Expo)
  - Tạo project với `npx create-expo-app toystore-mobile --template blank-typescript`
  - Cài đặt dependencies: `react-navigation@6.x` (native + stack + bottom-tabs), `zustand@4.x`, `@tanstack/react-query@5.x`, `axios@1.x`, `expo-secure-store`
  - Cài đặt `react-native-svg`, `react-native-image-swiper` (hoặc `react-native-reanimated-carousel`)
  - Tạo cấu trúc thư mục theo design section 3.2: `src/api/`, `src/store/`, `src/screens/`, `src/components/`, `src/navigation/`, `src/hooks/`
  - Tạo `src/api/client.ts` — Axios instance với `baseURL`, request interceptor đính kèm JWT từ secure store, response interceptor xử lý 401 (xóa token, redirect login)
  - _Requirements: 2.3, 2.4, 15.1_

- [x] 13. Implement Auth Screens (Mobile App)
  - [x] 13.1 Implement Auth Store và API
    - Tạo `src/api/auth.api.ts`: `register(data)`, `login(email, password)`, `getMe()`, `updateMe(data)`, `changePassword(oldPwd, newPwd)`
    - Tạo `src/store/auth.store.ts` (Zustand): state `user`, `token`; actions `login`, `logout`, `updateUser`
    - Implement `login` action: gọi API, lưu token vào `expo-secure-store`, set user state
    - Implement `logout` action: xóa token khỏi `expo-secure-store`, clear state
    - _Requirements: 2.1, 2.3, 2.5, 2.6_

  - [x] 13.2 Implement LoginScreen và RegisterScreen
    - Tạo `src/screens/auth/LoginScreen.tsx`: form email + password, validate client-side, gọi auth store login action
    - Tạo `src/screens/auth/RegisterScreen.tsx`: form name + email + password + phone, validate email format và password >= 8 ký tự trước khi submit
    - Hiển thị loading indicator khi đang gọi API
    - Hiển thị error message từ API response (409, 401)
    - _Requirements: 1.1, 1.4, 1.5, 1.6, 2.2_

- [x] 14. Implement Navigation (Mobile App)
  - Tạo `src/navigation/AuthStack.tsx` — Stack navigator chứa LoginScreen, RegisterScreen
  - Tạo `src/navigation/MainTabs.tsx` — Bottom Tab navigator với 4 tabs: Home, Cart (với CartBadge), Orders, Profile
  - Tạo `src/navigation/AppNavigator.tsx` — Root navigator: kiểm tra auth state từ Zustand, render AuthStack hoặc MainTabs
  - Implement screen transition animation <= 300ms
  - _Requirements: 2.4, 5.6, 15.2_

- [x] 15. Implement Home và Product Screens (Mobile App)
  - [x] 15.1 Implement HomeScreen và ProductListScreen
    - Tạo `src/api/products.api.ts`: `getCategories()`, `getProducts(params)`, `getProductDetail(id)`
    - Tạo `src/hooks/useProducts.ts` với TanStack Query: `useCategories()`, `useProducts(filters)`, `useProductDetail(id)`
    - Tạo `src/screens/home/HomeScreen.tsx`: hiển thị danh sách Category từ API, cache trang đầu
    - Tạo `src/screens/products/ProductListScreen.tsx`:
      - Hiển thị danh sách Product với phân trang 20/trang
      - Infinite scroll (tải thêm khi cuộn đến cuối)
      - Search bar với debounce
      - Filter giá (min/max)
      - Pull-to-refresh
      - Skeleton loading khi đang tải
      - Empty state khi không có kết quả
    - Tạo `src/components/ProductCard.tsx`, `src/components/SkeletonLoader.tsx`, `src/components/EmptyState.tsx`
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 15.4_

  - [x] 15.2 Implement ProductDetailScreen
    - Tạo `src/screens/products/ProductDetailScreen.tsx`:
      - Hiển thị: tên, mô tả, giá, gallery ảnh (swipe), tồn kho, category
      - Nếu `stockQuantity = 0`: hiển thị nhãn "Hết hàng", disable nút "Thêm vào giỏ hàng"
      - Nếu chưa đăng nhập: redirect đến LoginScreen khi nhấn "Thêm vào giỏ hàng"
      - Error state với nút "Thử lại" nếu API lỗi
    - Tạo `src/components/ErrorState.tsx`
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 5.6_

- [x] 16. Implement Cart Screen (Mobile App)
  - [x] 16.1 Implement Cart Store, API và CartScreen
    - Tạo `src/api/cart.api.ts`: `getCart()`, `addItem(productId, quantity)`, `updateItem(productId, quantity)`, `removeItem(productId)`, `clearCart()`
    - Tạo `src/store/cart.store.ts` (Zustand): state `itemCount`; action `setItemCount`
    - Tạo `src/hooks/useCart.ts` với TanStack Query: `useCart()`, `useAddToCart()`, `useUpdateCartItem()`, `useRemoveCartItem()`
    - Tạo `src/screens/cart/CartScreen.tsx`:
      - Danh sách CartItem với tên, ảnh, giá, số lượng (tăng/giảm/xóa)
      - Tổng giá trị cart = Σ(price × quantity)
      - Nút "Tiến hành thanh toán"
    - Tạo `src/components/CartBadge.tsx` — hiển thị badge số lượng trên tab icon, cập nhật realtime
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.7, 5.8_

- [x] 17. Implement Checkout và Order Screens (Mobile App)
  - [x] 17.1 Implement CheckoutScreen
    - Tạo `src/screens/checkout/CheckoutScreen.tsx`:
      - Hiển thị danh sách sản phẩm, tổng tiền, input địa chỉ giao hàng
      - Nút "Xác nhận đặt hàng": gọi `POST /orders` rồi `POST /payment/mock`
      - Loading indicator trong 1-2 giây mock payment delay
      - Khi thành công: navigate đến OrderDetailScreen
      - Khi thất bại: hiển thị error, giữ nguyên cart
      - Khi timeout: hiển thị hướng dẫn kiểm tra lịch sử đơn hàng
    - _Requirements: 6.1, 6.2, 6.5, 6.6, 6.7, 6.8_

  - [x] 17.2 Implement OrderListScreen và OrderDetailScreen
    - Tạo `src/api/orders.api.ts`: `getOrders()`, `getOrderDetail(id)`
    - Tạo `src/screens/orders/OrderListScreen.tsx`:
      - Danh sách orders sort theo `createdAt` DESC
      - Hiển thị: mã đơn, ngày đặt, tổng tiền, status (màu sắc phân biệt)
      - Pull-to-refresh
    - Tạo `src/screens/orders/OrderDetailScreen.tsx`: danh sách sản phẩm, số lượng, giá, địa chỉ giao hàng
    - Status colors: `pending`/`processing` → vàng; `shipped`/`delivered` → xanh lá; `cancelled` → đỏ
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [x] 18. Implement Profile Screen (Mobile App)
  - Tạo `src/screens/profile/ProfileScreen.tsx`:
    - Hiển thị: họ tên, email, số điện thoại, địa chỉ mặc định
    - Form cập nhật thông tin cá nhân
    - Form đổi mật khẩu (mật khẩu cũ + mới)
    - Nút đăng xuất
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 2.5_

- [x] 19. Implement network error handling và caching (Mobile App)
  - Thêm network connectivity check: khi mất mạng hiển thị banner "Không có kết nối mạng", disable các thao tác cần mạng
  - Cấu hình TanStack Query cache: `staleTime` cho categories và products trang đầu để hiển thị ngay khi mở app
  - Đảm bảo loading indicator hiển thị cho mọi thao tác mạng
  - _Requirements: 15.1, 15.3, 15.4_

- [x] 20. Checkpoint Mobile App — Đảm bảo toàn bộ luồng hoạt động
  - Đảm bảo tất cả tests pass, ask the user if questions arise.
  - Kiểm tra luồng: Register → Login → Browse → Add to Cart → Checkout → View Order
  - Kiểm tra JWT auto-attach và redirect khi token hết hạn

- [x] 21. Khởi tạo dự án Admin App (React Web + Vite + Ant Design)
  - Tạo project với `npm create vite@latest toystore-admin -- --template react-ts`
  - Cài đặt dependencies: `react-router-dom@6.x`, `@tanstack/react-query@5.x`, `antd@5.x`, `recharts@2.x`, `axios@1.x`
  - Tạo cấu trúc thư mục: `src/api/`, `src/pages/`, `src/components/`, `src/store/`
  - Tạo Axios instance với JWT interceptor (tương tự mobile)
  - Cấu hình React Router với protected routes (redirect về login nếu chưa auth hoặc không phải admin)
  - _Requirements: 9.1, 9.2, 9.3, 14.1, 14.2_

- [x] 22. Implement Admin Login và Layout
  - Tạo `src/pages/LoginPage.tsx`: form email + password, gọi `POST /auth/login`, kiểm tra role `admin`, lưu token
  - Tạo layout chính với Ant Design `Layout`: Sidebar menu với 4 mục (Sản phẩm, Đơn hàng, Người dùng, Báo cáo), Header với thông tin admin và nút logout
  - _Requirements: 9.1, 9.3_

- [x] 23. Implement Product Management (Admin App)
  - Tạo `src/pages/ProductsPage.tsx`:
    - Bảng danh sách products với phân trang 20/trang, search theo tên
    - Nút "Thêm sản phẩm" mở modal/drawer với form: tên, mô tả, giá, số lượng, category, upload ảnh
    - Nút "Sửa" mở form cập nhật
    - Nút "Xóa" với confirm dialog → soft delete
    - Upload ảnh: chỉ JPEG/PNG, tối đa 5MB, preview trước khi upload
  - Tạo `src/pages/CategoriesPage.tsx` (hoặc tích hợp vào ProductsPage): CRUD categories
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

- [x] 24. Implement Order Management (Admin App)
  - Tạo `src/pages/OrdersPage.tsx`:
    - Bảng danh sách orders với phân trang, filter theo status và khoảng thời gian
    - Cột hiển thị: mã đơn, khách hàng, tổng tiền, status, ngày tạo
    - Click vào order mở modal chi tiết: thông tin khách hàng, danh sách sản phẩm, địa chỉ, lịch sử thay đổi status
    - Dropdown chọn status mới (chỉ hiển thị các transition hợp lệ)
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

- [x] 25. Implement User Management (Admin App)
  - Tạo `src/pages/UsersPage.tsx`:
    - Bảng danh sách users với phân trang, search theo tên hoặc email
    - Cột hiển thị: họ tên, email, số điện thoại, trạng thái, ngày đăng ký
    - Nút "Khóa"/"Mở khóa" tài khoản với confirm dialog
  - _Requirements: 12.1, 12.2, 12.4, 12.5_

- [x] 26. Implement Reports và Dashboard (Admin App)
  - Tạo `src/pages/ReportsPage.tsx`:
    - Date range picker để chọn khoảng thời gian (mặc định 30 ngày gần nhất)
    - Summary cards: tổng đơn hàng, tổng doanh thu, số khách hàng mới
    - Line chart (Recharts) doanh thu theo ngày
    - Bar chart (Recharts) doanh thu theo tháng
    - Bảng top 10 sản phẩm bán chạy
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

- [x] 27. Final Checkpoint — Đảm bảo toàn bộ hệ thống hoạt động
  - Đảm bảo tất cả tests pass, ask the user if questions arise.
  - Kiểm tra luồng Admin: Login → Quản lý sản phẩm → Xem đơn hàng → Cập nhật status → Xem báo cáo
  - Kiểm tra phân quyền: user thường không truy cập được admin endpoints (HTTP 403)
  - Kiểm tra response format nhất quán trên toàn bộ API

---

## Notes

- Tasks đánh dấu `*` là optional, có thể bỏ qua để triển khai MVP nhanh hơn
- Mỗi task tham chiếu requirements cụ thể để đảm bảo traceability
- Backend phải hoàn thành trước khi bắt đầu Mobile App và Admin App
- Mobile App và Admin App có thể phát triển song song sau khi Backend hoàn thành
- Property tests (P1–P6) kiểm chứng các invariant quan trọng của hệ thống
- Mock Payment được dùng cho toàn bộ luồng thanh toán (không tích hợp cổng thật)
