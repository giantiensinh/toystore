# Bugfix Requirements Document

## Introduction

Ứng dụng ToyStore Mobile hiện đang gặp 2 vấn đề quan trọng ảnh hưởng đến khả năng sử dụng và phát triển của ứng dụng:

- **Network connectivity issues**: Người dùng không thể đăng ký tài khoản mới và gặp lỗi kết nối khi chạy app trên điện thoại thật
- **Backend complexity**: Backend hiện tại quá phức tạp, cần đơn giản hóa để dễ sử dụng và bảo trì

Các vấn đề này cần được khắc phục để đảm bảo ứng dụng hoạt động ổn định và dễ dàng phát triển.

**Lưu ý**: Các vấn đề UI Profile header và localization (tiếng Việt) đã được fix trước đó và không nằm trong scope của bugfix này.

---

## Bug Analysis

### Current Behavior (Defect)

#### 1. Network Connectivity Issues

1.1 WHEN người dùng nhấn nút "Đăng ký" trên RegisterScreen THEN hệ thống hiển thị lỗi network và không thể tạo tài khoản mới

1.2 WHEN ứng dụng chạy trên điện thoại Android thật với IP backend đã được cấu hình (192.168.2.20) THEN hệ thống báo lỗi network và không kết nối được với backend

1.3 WHEN backend đang chạy trên port 3000 và mobile app cố gắng kết nối THEN request bị timeout hoặc connection refused

#### 2. Backend Complexity Issues

2.1 WHEN developer cần setup và chạy backend THEN phải cấu hình nhiều thành phần phức tạp (PostgreSQL, Prisma, Docker, migrations, seed data)

2.2 WHEN backend gặp lỗi database connection THEN ứng dụng không thể hoạt động và khó debug

---

### Expected Behavior (Correct)

#### 1. Network Connectivity Fixes

2.1 WHEN người dùng nhấn nút "Đăng ký" trên RegisterScreen với thông tin hợp lệ THEN hệ thống SHALL kết nối thành công với backend và tạo tài khoản mới

2.2 WHEN ứng dụng chạy trên điện thoại Android thật trong cùng mạng WiFi với máy tính chạy backend THEN hệ thống SHALL kết nối thành công với backend qua IP 192.168.2.20:3000

2.3 WHEN backend đang chạy và mobile app gửi request THEN hệ thống SHALL nhận được response thành công trong vòng 10 giây

2.4 WHEN có vấn đề về network configuration (firewall, wrong IP, backend not running) THEN hệ thống SHALL hiển thị thông báo lỗi rõ ràng bằng tiếng Việt hướng dẫn người dùng kiểm tra

#### 2. Backend Simplification

2.5 WHEN developer cần chạy backend cho development THEN hệ thống SHALL cung cấp option sử dụng mock backend hoặc in-memory database đơn giản không cần PostgreSQL/Docker

2.6 WHEN backend sử dụng mock mode THEN tất cả API endpoints SHALL hoạt động bình thường với dữ liệu giả lập trong memory

---

### Unchanged Behavior (Regression Prevention)

#### 1. Authentication Flow

3.1 WHEN người dùng đăng nhập với tài khoản hợp lệ THEN hệ thống SHALL CONTINUE TO xác thực và trả về JWT token như hiện tại

3.2 WHEN người dùng đã đăng nhập và token còn hạn THEN hệ thống SHALL CONTINUE TO tự động đính kèm token vào mọi request

#### 2. UI Components

2.3 WHEN người dùng tương tác với các màn hình khác (Home, Cart, Orders, Profile) THEN hệ thống SHALL CONTINUE TO hoạt động bình thường với layout hiện tại

2.4 WHEN người dùng nhấn nút "Đăng xuất" THEN hệ thống SHALL CONTINUE TO xóa token và chuyển về màn hình đăng nhập

#### 3. API Functionality

3.1 WHEN mobile app gửi request đến các endpoint khác (products, cart, orders) THEN backend SHALL CONTINUE TO xử lý và trả về response đúng format

3.2 WHEN admin sử dụng Admin App THEN tất cả chức năng quản lý SHALL CONTINUE TO hoạt động bình thường

---

## Bug Condition Analysis

### Bug Condition 1: Network Connection Failure

**Bug Condition Function:**
```pascal
FUNCTION isNetworkBugCondition(request)
  INPUT: request of type HTTPRequest
  OUTPUT: boolean
  
  // Returns true when network connection fails
  RETURN (
    request.target = "http://192.168.2.20:3000/api/v1/auth/register" OR
    request.target MATCHES "http://192.168.2.20:3000/api/v1/*"
  ) AND (
    request.status = "timeout" OR
    request.status = "connection_refused" OR
    request.status = "network_error"
  )
END FUNCTION
```

**Property Specification:**
```pascal
// Property: Fix Checking - Network Connection Success
FOR ALL request WHERE isNetworkBugCondition(request) DO
  result ← sendRequest'(request)
  ASSERT (
    result.status = 200 OR result.status = 201 OR result.status = 400 OR result.status = 401
  ) AND (
    result.responseTime < 10000 // milliseconds
  )
END FOR
```

**Preservation Goal:**
```pascal
// Property: Preservation Checking - Other API Calls
FOR ALL request WHERE NOT isNetworkBugCondition(request) DO
  ASSERT sendRequest(request) = sendRequest'(request)
END FOR
```

---

### Bug Condition 2: Backend Complexity

**Bug Condition Function:**
```pascal
FUNCTION isBackendComplexityBugCondition(setup)
  INPUT: setup of type BackendSetup
  OUTPUT: boolean
  
  // Returns true when backend requires complex setup
  RETURN (
    setup.requiresDocker = true OR
    setup.requiresPostgreSQL = true OR
    setup.requiresPrisma = true OR
    setup.requiresMigrations = true
  )
END FUNCTION
```

**Property Specification:**
```pascal
// Property: Fix Checking - Simplified Backend Option
FOR ALL setup WHERE isBackendComplexityBugCondition(setup) DO
  result ← initializeBackend'(setup)
  ASSERT (
    result.hasMockMode = true AND
    result.mockMode.requiresDocker = false AND
    result.mockMode.requiresDatabase = false AND
    result.mockMode.startupTime < 5000 // milliseconds
  )
END FOR
```

---

## Summary

Bugfix này giải quyết 2 vấn đề chính:

1. **Network connectivity**: Khắc phục lỗi kết nối giữa mobile app và backend, đảm bảo registration và các API calls hoạt động ổn định
2. **Backend simplification**: Cung cấp option mock backend đơn giản cho development

Các fix này sẽ cải thiện đáng kể khả năng sử dụng và phát triển của ứng dụng ToyStore Mobile.
