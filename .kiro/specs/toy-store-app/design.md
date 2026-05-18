# Tài liệu Thiết kế Kỹ thuật (Technical Design Document)

## ToyStore — Shop Bán Đồ Chơi

---

## 1. Kiến trúc tổng thể

Hệ thống theo kiến trúc **3-tier**:

```
┌─────────────────────────────────────────────────────┐
│                   CLIENT TIER                        │
│  ┌──────────────────┐    ┌──────────────────────┐   │
│  │  Mobile App (RN) │    │   Admin App (React)  │   │
│  │  Khách hàng      │    │   Quản trị viên      │   │
│  └────────┬─────────┘    └──────────┬───────────┘   │
└───────────┼──────────────────────────┼───────────────┘
            │ REST API (HTTP/JSON)      │
┌───────────┼──────────────────────────┼───────────────┐
│           │      API TIER            │               │
│  ┌────────▼──────────────────────────▼────────────┐  │
│  │              Node.js + Express                  │  │
│  │  Auth │ Products │ Cart │ Orders │ Payment │ Reports │
│  └────────────────────────┬────────────────────────┘  │
└───────────────────────────┼────────────────────────────┘
                            │ SQL queries
┌───────────────────────────┼────────────────────────────┐
│                  DATA TIER │                            │
│  ┌─────────────────────────▼──────────────────────┐    │
│  │              PostgreSQL Database                │    │
│  └─────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────┐   │
│  │         Cloudinary / Local Storage (Images)      │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

---

## 2. Tech Stack

### 2.1 Mobile App — React Native

| Thư viện | Phiên bản | Mục đích |
|---|---|---|
| React Native | 0.73.x | Framework mobile |
| Expo | 50.x | Toolchain & build |
| React Navigation | 6.x | Điều hướng màn hình |
| Zustand | 4.x | State management (nhẹ, đơn giản) |
| TanStack Query | 5.x | Data fetching & caching |
| Axios | 1.x | HTTP client |
| expo-secure-store | latest | Lưu JWT an toàn |
| react-native-svg | latest | Biểu đồ & icon |
| react-native-image-swiper | latest | Gallery ảnh sản phẩm |

**Lý do chọn Expo:** Dễ build & demo, không cần cấu hình native phức tạp, phù hợp môi trường học thuật.

**Lý do chọn Zustand:** Nhẹ hơn Redux, boilerplate ít, phù hợp quy mô đồ án.

### 2.2 Admin App — React Web

| Thư viện | Phiên bản | Mục đích |
|---|---|---|
| React | 18.x | UI framework |
| Vite | 5.x | Build tool |
| React Router | 6.x | Routing |
| TanStack Query | 5.x | Data fetching |
| Ant Design | 5.x | UI component library |
| Recharts | 2.x | Biểu đồ doanh thu |
| Axios | 1.x | HTTP client |

### 2.3 Backend — Node.js + Express

| Thư viện | Phiên bản | Mục đích |
|---|---|---|
| Node.js | 20.x LTS | Runtime |
| Express | 4.x | Web framework |
| Prisma | 5.x | ORM |
| PostgreSQL | 16.x | Database |
| jsonwebtoken | 9.x | JWT auth |
| bcryptjs | 2.x | Hash mật khẩu |
| multer | 1.x | Upload ảnh |
| zod | 3.x | Validation schema |
| morgan | 1.x | HTTP request logging |
| cors | 2.x | CORS middleware |

**Lý do chọn Express:** Quen thuộc, tài liệu phong phú, phù hợp REST API đơn giản.

**Lý do chọn Prisma:** Type-safe ORM, migration dễ, tích hợp tốt với PostgreSQL.

**Lý do chọn PostgreSQL:** Relational DB phù hợp dữ liệu có quan hệ chặt (orders, products, users).

---

## 3. Cấu trúc thư mục

### 3.1 Backend

```
toystore-backend/
├── src/
│   ├── config/
│   │   ├── database.ts        # Prisma client
│   │   └── env.ts             # Environment variables
│   ├── middleware/
│   │   ├── auth.middleware.ts  # JWT verify
│   │   ├── admin.middleware.ts # Admin role check
│   │   └── error.middleware.ts # Global error handler
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.router.ts
│   │   │   ├── auth.controller.ts
│   │   │   └── auth.service.ts
│   │   ├── products/
│   │   │   ├── products.router.ts
│   │   │   ├── products.controller.ts
│   │   │   └── products.service.ts
│   │   ├── categories/
│   │   ├── cart/
│   │   ├── orders/
│   │   ├── payment/
│   │   └── reports/
│   ├── utils/
│   │   ├── response.ts        # Standard response helper
│   │   └── mock-payment.ts    # Mock payment logic
│   └── app.ts
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── uploads/                   # Local image storage
└── package.json
```

### 3.2 Mobile App

```
toystore-mobile/
├── src/
│   ├── api/
│   │   ├── client.ts          # Axios instance + interceptors
│   │   ├── auth.api.ts
│   │   ├── products.api.ts
│   │   ├── cart.api.ts
│   │   └── orders.api.ts
│   ├── store/
│   │   ├── auth.store.ts      # Zustand: user & token
│   │   └── cart.store.ts      # Zustand: cart badge count
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   └── RegisterScreen.tsx
│   │   ├── home/
│   │   │   └── HomeScreen.tsx
│   │   ├── products/
│   │   │   ├── ProductListScreen.tsx
│   │   │   └── ProductDetailScreen.tsx
│   │   ├── cart/
│   │   │   └── CartScreen.tsx
│   │   ├── checkout/
│   │   │   └── CheckoutScreen.tsx
│   │   ├── orders/
│   │   │   ├── OrderListScreen.tsx
│   │   │   └── OrderDetailScreen.tsx
│   │   └── profile/
│   │       └── ProfileScreen.tsx
│   ├── components/
│   │   ├── ProductCard.tsx
│   │   ├── CartBadge.tsx
│   │   ├── SkeletonLoader.tsx
│   │   ├── EmptyState.tsx
│   │   └── ErrorState.tsx
│   ├── navigation/
│   │   ├── AppNavigator.tsx   # Root navigator
│   │   ├── AuthStack.tsx
│   │   └── MainTabs.tsx       # Bottom tab navigator
│   └── hooks/
│       ├── useProducts.ts
│       └── useCart.ts
└── app.json
```

### 3.3 Admin App

```
toystore-admin/
├── src/
│   ├── api/
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── DashboardPage.tsx
│   │   ├── ProductsPage.tsx
│   │   ├── OrdersPage.tsx
│   │   ├── UsersPage.tsx
│   │   └── ReportsPage.tsx
│   ├── components/
│   └── store/
└── vite.config.ts
```

---

## 4. Thiết kế API

### Quy ước chung

- Base URL: `http://localhost:3000/api/v1`
- Response format:
```json
{
  "success": true,
  "data": {},
  "message": "OK"
}
```
- Phân trang: `?page=1&limit=20`
- Auth header: `Authorization: Bearer <token>`

---

### 4.1 Auth API

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| POST | `/auth/register` | ❌ | Đăng ký tài khoản |
| POST | `/auth/login` | ❌ | Đăng nhập |
| GET | `/auth/me` | ✅ User | Lấy thông tin cá nhân |
| PUT | `/auth/me` | ✅ User | Cập nhật thông tin |
| PUT | `/auth/change-password` | ✅ User | Đổi mật khẩu |

**POST /auth/register — Request:**
```json
{
  "name": "Nguyen Van A",
  "email": "user@example.com",
  "password": "password123",
  "phone": "0901234567"
}
```

**POST /auth/login — Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGci...",
    "user": { "id": 1, "name": "...", "email": "...", "role": "user" }
  },
  "message": "Đăng nhập thành công"
}
```

---

### 4.2 Categories API

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/categories` | ❌ | Lấy tất cả danh mục |
| POST | `/categories` | ✅ Admin | Tạo danh mục |
| PUT | `/categories/:id` | ✅ Admin | Cập nhật danh mục |
| DELETE | `/categories/:id` | ✅ Admin | Xóa danh mục |

---

### 4.3 Products API

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/products` | ❌ | Danh sách sản phẩm (filter, search, paginate) |
| GET | `/products/:id` | ❌ | Chi tiết sản phẩm |
| POST | `/products` | ✅ Admin | Tạo sản phẩm |
| PUT | `/products/:id` | ✅ Admin | Cập nhật sản phẩm |
| DELETE | `/products/:id` | ✅ Admin | Soft delete sản phẩm |
| POST | `/products/:id/images` | ✅ Admin | Upload ảnh sản phẩm |

**GET /products — Query params:**
```
?page=1&limit=20&categoryId=2&search=lego&minPrice=50000&maxPrice=500000
```

---

### 4.4 Cart API

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/cart` | ✅ User | Lấy giỏ hàng hiện tại |
| POST | `/cart/items` | ✅ User | Thêm sản phẩm vào giỏ |
| PUT | `/cart/items/:productId` | ✅ User | Cập nhật số lượng |
| DELETE | `/cart/items/:productId` | ✅ User | Xóa sản phẩm khỏi giỏ |
| DELETE | `/cart` | ✅ User | Xóa toàn bộ giỏ hàng |

**POST /cart/items — Request:**
```json
{ "productId": 5, "quantity": 2 }
```

---

### 4.5 Orders API

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/orders` | ✅ User | Lịch sử đơn hàng của user |
| GET | `/orders/:id` | ✅ User | Chi tiết đơn hàng |
| POST | `/orders` | ✅ User | Tạo đơn hàng từ giỏ hàng |
| GET | `/admin/orders` | ✅ Admin | Tất cả đơn hàng (filter) |
| PUT | `/admin/orders/:id/status` | ✅ Admin | Cập nhật trạng thái |

**POST /orders — Request:**
```json
{ "shippingAddress": "123 Nguyen Hue, Q1, TP.HCM" }
```

---

### 4.6 Payment API

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| POST | `/payment/mock` | ✅ User | Giả lập thanh toán |

**POST /payment/mock — Request:**
```json
{ "orderId": 10 }
```

**Response (sau 1-2 giây delay):**
```json
{
  "success": true,
  "data": {
    "transactionId": "MOCK-1713000000-10",
    "status": "success",
    "amount": 350000
  },
  "message": "Thanh toán thành công"
}
```

---

### 4.7 Reports API (Admin)

| Method | Endpoint | Auth | Mô tả |
|---|---|---|---|
| GET | `/admin/reports/revenue` | ✅ Admin | Doanh thu theo ngày |
| GET | `/admin/reports/top-products` | ✅ Admin | Top 10 sản phẩm bán chạy |
| GET | `/admin/reports/summary` | ✅ Admin | Tổng quan (orders, revenue, users) |

**GET /admin/reports/revenue — Query params:**
```
?startDate=2026-01-01&endDate=2026-04-15
```

---

## 5. Database Schema (Prisma)

```prisma
model User {
  id           Int      @id @default(autoincrement())
  name         String
  email        String   @unique
  passwordHash String
  phone        String?
  address      String?
  role         String   @default("user")  // "user" | "admin"
  status       String   @default("active") // "active" | "locked"
  createdAt    DateTime @default(now())
  orders       Order[]
  cart         Cart?
}

model Category {
  id          Int       @id @default(autoincrement())
  name        String
  description String?
  imageUrl    String?
  createdAt   DateTime  @default(now())
  products    Product[]
}

model Product {
  id            Int            @id @default(autoincrement())
  categoryId    Int
  name          String
  description   String?
  price         Decimal
  stockQuantity Int            @default(0)
  isActive      Boolean        @default(true)
  createdAt     DateTime       @default(now())
  category      Category       @relation(fields: [categoryId], references: [id])
  images        ProductImage[]
  cartItems     CartItem[]
  orderItems    OrderItem[]
}

model ProductImage {
  id        Int     @id @default(autoincrement())
  productId Int
  imageUrl  String
  isPrimary Boolean @default(false)
  product   Product @relation(fields: [productId], references: [id])
}

model Cart {
  id        Int        @id @default(autoincrement())
  userId    Int        @unique
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt
  user      User       @relation(fields: [userId], references: [id])
  items     CartItem[]
}

model CartItem {
  id        Int     @id @default(autoincrement())
  cartId    Int
  productId Int
  quantity  Int
  cart      Cart    @relation(fields: [cartId], references: [id])
  product   Product @relation(fields: [productId], references: [id])

  @@unique([cartId, productId])
}

model Order {
  id              Int         @id @default(autoincrement())
  userId          Int
  totalAmount     Decimal
  status          String      @default("pending")
  shippingAddress String
  createdAt       DateTime    @default(now())
  updatedAt       DateTime    @updatedAt
  user            User        @relation(fields: [userId], references: [id])
  items           OrderItem[]
  payment         Payment?
}

model OrderItem {
  id        Int     @id @default(autoincrement())
  orderId   Int
  productId Int
  quantity  Int
  unitPrice Decimal
  order     Order   @relation(fields: [orderId], references: [id])
  product   Product @relation(fields: [productId], references: [id])
}

model Payment {
  id            Int      @id @default(autoincrement())
  orderId       Int      @unique
  amount        Decimal
  method        String   @default("mock")
  status        String   @default("pending") // "pending" | "success" | "failed"
  transactionId String?
  createdAt     DateTime @default(now())
  order         Order    @relation(fields: [orderId], references: [id])
}
```

---

## 6. Luồng xử lý chính

### 6.1 Auth Flow

```
User nhập email/password
        │
        ▼
Mobile_App validate client-side
        │
        ▼
POST /auth/login ──► Auth_Service
        │               │
        │         Kiểm tra email tồn tại
        │               │
        │         bcrypt.compare(password, hash)
        │               │
        │         Tạo JWT (7 ngày)
        │               │
        ◄───────────────┘
        │
expo-secure-store.setItem("token", jwt)
        │
        ▼
Chuyển đến HomeScreen
```

### 6.2 Checkout Flow (Mock Payment)

```
User nhấn "Tiến hành thanh toán"
        │
        ▼
GET /cart ──► Hiển thị màn hình xác nhận
        │
User nhấn "Xác nhận đặt hàng"
        │
        ▼
POST /orders { shippingAddress }
        │
Order_Service:
  1. Lấy Cart của user
  2. Kiểm tra tồn kho từng sản phẩm
  3. Tạo Order (status: "pending")
  4. Tạo OrderItems
        │
        ▼
POST /payment/mock { orderId }
        │
Payment_Service:
  1. setTimeout(1500ms) — giả lập delay
  2. Tạo transactionId = "MOCK-{timestamp}-{orderId}"
  3. Cập nhật Payment.status = "success"
  4. Cập nhật Order.status = "paid"
  5. Giảm stock_quantity từng sản phẩm
  6. Xóa Cart
        │
        ▼
Mobile_App hiển thị màn hình "Đặt hàng thành công"
Chuyển đến OrderDetailScreen
```

### 6.3 Order Status Flow

```
pending ──► paid ──► processing ──► shipped ──► delivered
   │          │           │              │
   └──────────┴───────────┴──────────────┴──► cancelled
```

---

## 7. Thiết kế Navigation (Mobile App)

```
AppNavigator
├── AuthStack (khi chưa đăng nhập)
│   ├── LoginScreen
│   └── RegisterScreen
│
└── MainTabs (khi đã đăng nhập)
    ├── HomeTab
    │   ├── HomeScreen
    │   ├── ProductListScreen
    │   └── ProductDetailScreen
    ├── CartTab
    │   ├── CartScreen
    │   └── CheckoutScreen
    ├── OrdersTab
    │   ├── OrderListScreen
    │   └── OrderDetailScreen
    └── ProfileTab
        └── ProfileScreen
```

---

## 8. Correctness Properties (Property-Based Testing)

Các thuộc tính đúng đắn cần được kiểm chứng bằng property-based testing:

### P1 — Cart Total Invariant
**Mô tả:** Tổng giá trị giỏ hàng luôn bằng tổng (price × quantity) của tất cả CartItem.

```
∀ cart: Cart,
  cart.total = Σ (item.product.price × item.quantity)
  for all item in cart.items
```

### P2 — Stock Non-Negative Invariant
**Mô tả:** Số lượng tồn kho của sản phẩm không bao giờ âm sau bất kỳ thao tác nào.

```
∀ product: Product, ∀ operation: checkout | admin_update,
  product.stockQuantity >= 0
```

### P3 — Order Status Transition Validity
**Mô tả:** Trạng thái đơn hàng chỉ được chuyển theo luồng hợp lệ đã định nghĩa.

```
validTransitions = {
  pending: [paid, cancelled],
  paid: [processing, cancelled],
  processing: [shipped, cancelled],
  shipped: [delivered, cancelled],
  delivered: [],
  cancelled: []
}

∀ order: Order, ∀ newStatus: OrderStatus,
  transition(order.status → newStatus) ∈ validTransitions[order.status]
```

### P4 — Cart Cleared After Successful Payment
**Mô tả:** Sau khi thanh toán thành công, giỏ hàng của user phải rỗng.

```
∀ user: User, ∀ payment: Payment where payment.status = "success",
  user.cart.items = []
```

### P5 — OrderItem Price Snapshot
**Mô tả:** Giá trong OrderItem phải bằng giá sản phẩm tại thời điểm đặt hàng (không thay đổi khi admin cập nhật giá sau).

```
∀ orderItem: OrderItem,
  orderItem.unitPrice = product.price at time of order creation
  (immutable after order creation)
```

### P6 — Authentication Role Isolation
**Mô tả:** Endpoint admin không thể được truy cập bởi user thông thường.

```
∀ request: Request where request.path starts with "/admin",
  request.user.role = "admin"
  OR response.status = 403
```

---

## 9. Môi trường & Cấu hình

### Environment Variables (Backend)

```env
DATABASE_URL="postgresql://user:password@localhost:5432/toystore"
JWT_SECRET="your-secret-key-min-32-chars"
JWT_EXPIRES_IN="7d"
PORT=3000
UPLOAD_DIR="./uploads"
MAX_FILE_SIZE=5242880   # 5MB in bytes
MOCK_PAYMENT_DELAY=1500 # ms
```

### Ports

| Service | Port |
|---|---|
| Backend API | 3000 |
| Admin Web | 5173 (Vite dev) |
| PostgreSQL | 5432 |
| Mobile (Expo) | 8081 |
