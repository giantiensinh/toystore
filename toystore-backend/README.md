# ToyStore Backend API

Backend REST API cho ứng dụng ToyStore - Hệ thống thương mại điện tử bán đồ chơi.

## Tech Stack

- **Runtime**: Node.js 20.x LTS
- **Framework**: Express 4.x
- **Database**: PostgreSQL 16.x
- **ORM**: Prisma 5.x
- **Authentication**: JWT (jsonwebtoken 9.x)
- **Password Hashing**: bcryptjs 2.x
- **File Upload**: multer 1.x
- **Validation**: zod 3.x
- **Logging**: morgan 1.x
- **CORS**: cors 2.x

## Cài đặt

### 1. Cài đặt dependencies

```bash
npm install
```

### 2. Khởi động PostgreSQL qua Docker

Từ thư mục root workspace:

```bash
docker-compose up -d
```

### 3. Cấu hình môi trường

File `.env` đã được tạo sẵn với các giá trị mặc định. Cập nhật nếu cần:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/toystore
JWT_SECRET=your-super-secret-jwt-key-min-32-characters-long-change-in-production
JWT_EXPIRES_IN=7d
PORT=3000
NODE_ENV=development
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=5242880
MOCK_PAYMENT_DELAY=1500
```

### 4. Chạy migrations (sẽ thực hiện ở Task 2)

```bash
npm run prisma:migrate
```

### 5. Khởi động server

Development mode (với PostgreSQL):
```bash
npm run dev
```

## 🎯 Mock Mode (Không cần PostgreSQL)

Nếu bạn muốn chạy backend mà không cần cài đặt PostgreSQL hoặc Docker, sử dụng **Mock Mode**:

```bash
npm run dev:mock
```

### Tính năng Mock Mode:
- ✅ Không cần PostgreSQL
- ✅ Không cần Docker
- ✅ Không cần Prisma migrations
- ✅ Khởi động trong ~3 giây
- ✅ Dữ liệu được lưu trong memory
- ✅ Hỗ trợ tất cả API endpoints cơ bản

### Đăng nhập với Mock Mode:
- **Admin**: admin@toystore.com / admin123
- **User**: user@toystore.com / user123

### Production với Mock Mode:
```bash
npm run start:mock
```

### So sánh:

| Chế độ | Database | Khởi động | Phù hợp |
|--------|----------|-----------|---------|
| `npm run dev` | PostgreSQL | ~15s | Production |
| `npm run dev:mock` | In-memory | ~3s | Development nhanh |

**Khuyến nghị**: Dùng mock mode khi phát triển mobile app, dùng real mode khi test với database thật.

Production mode:
```bash
npm run build
npm start
```

## API Endpoints

Base URL: `http://localhost:3000/api/v1`

### Health Check
- `GET /health` - Kiểm tra trạng thái server

### API Info
- `GET /api/v1` - Thông tin API và danh sách endpoints

## Scripts

- `npm run dev` - Chạy server ở development mode với ts-node
- `npm run build` - Build TypeScript sang JavaScript
- `npm start` - Chạy server production từ dist/
- `npm run prisma:generate` - Generate Prisma Client
- `npm run prisma:migrate` - Chạy database migrations
- `npm run prisma:studio` - Mở Prisma Studio (GUI quản lý database)

## Cấu trúc thư mục

```
toystore-backend/
├── src/
│   ├── config/
│   │   └── env.ts              # Environment configuration
│   ├── app.ts                  # Express app setup
│   └── server.ts               # Server entry point
├── uploads/                    # File upload storage
├── .env                        # Environment variables
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## Response Format

Tất cả API responses tuân theo format chuẩn:

```json
{
  "success": true,
  "data": {},
  "message": "Success message"
}
```

Error response:

```json
{
  "success": false,
  "data": null,
  "message": "Error message"
}
```

## Requirements Validated

Task này validate các requirements:
- **14.1**: JWT-based authentication setup
- **14.3**: Standard JSON response format
- **14.6**: Request logging với morgan
