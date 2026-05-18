# 🎮 Demo Mode - Không cần Backend

## ✅ Đã thêm chức năng Demo Mode

Bây giờ app có thể chạy **KHÔNG CẦN BACKEND** để test giao diện!

## 🚀 Cách sử dụng

### 1. Khởi động app

```bash
cd toystore-mobile
npx expo start --clear
```

### 2. Quét QR code trên điện thoại

### 3. Nhấn nút "🎮 Demo Mode (Không cần mạng)"

App sẽ đăng nhập với tài khoản demo:
- **Email:** demo@toystore.com
- **Tên:** Demo User
- **Không cần kết nối backend!**

## 📋 Tính năng Demo Mode

### ✅ Hoạt động:
- ✅ Đăng nhập demo (không cần mạng)
- ✅ Xem giao diện app
- ✅ Navigate giữa các màn hình
- ✅ Test UI/UX

### ❌ Không hoạt động:
- ❌ Lấy dữ liệu thật từ backend
- ❌ Đăng ký tài khoản mới
- ❌ Thêm sản phẩm vào giỏ hàng
- ❌ Đặt hàng

## 🔧 Bật/Tắt Demo Mode

**File:** `toystore-mobile/src/store/auth.store.ts`

```typescript
// Dòng 5:
const DEMO_MODE = true;  // true = Bật Demo Mode
const DEMO_MODE = false; // false = Tắt Demo Mode (dùng backend thật)
```

### Khi DEMO_MODE = true:
- Hiển thị nút "Demo Mode" trên màn hình Login
- Có thể đăng nhập không cần backend

### Khi DEMO_MODE = false:
- Không hiển thị nút "Demo Mode"
- Bắt buộc phải có backend để đăng nhập

## 🎯 Workflow khuyến nghị

### Giai đoạn 1: Test UI (Demo Mode)
```bash
# Bật Demo Mode trong auth.store.ts
const DEMO_MODE = true;

# Khởi động Expo
cd toystore-mobile
npx expo start --clear

# Test giao diện không cần backend
```

### Giai đoạn 2: Test Backend (Real Mode)
```bash
# Tắt Demo Mode trong auth.store.ts
const DEMO_MODE = false;

# Khởi động backend
cd toystore-backend
npm run dev

# Khởi động Expo
cd toystore-mobile
npx expo start --clear

# Test với backend thật
```

## 📝 Tài khoản Demo

```typescript
{
  id: 1,
  name: 'Demo User',
  email: 'demo@toystore.com',
  role: 'user',
  status: 'active',
}
```

## 💡 Lợi ích Demo Mode

1. **Test UI nhanh** - Không cần setup backend
2. **Không lo lỗi network** - Hoạt động offline
3. **Demo cho khách hàng** - Không cần internet
4. **Development nhanh** - Focus vào UI/UX

## 🔄 Chuyển đổi giữa Demo và Real

### Từ Demo → Real:
1. Logout khỏi Demo Mode
2. Đổi `DEMO_MODE = false` trong `auth.store.ts`
3. Restart Expo
4. Login với tài khoản thật

### Từ Real → Demo:
1. Logout khỏi tài khoản thật
2. Đổi `DEMO_MODE = true` trong `auth.store.ts`
3. Restart Expo
4. Nhấn nút "Demo Mode"

## 🎨 Giao diện

**Màn hình Login:**
```
┌─────────────────────────┐
│      ToyStore           │
│    Welcome Back         │
│                         │
│  Email: [_________]     │
│  Password: [_______]    │
│                         │
│  ┌─────────────────┐    │
│  │     Login       │    │
│  └─────────────────┘    │
│                         │
│  ┌─────────────────┐    │
│  │ 🎮 Demo Mode    │    │ ← NÚT MỚI!
│  │ (Không cần mạng)│    │
│  └─────────────────┘    │
│                         │
│  Don't have account?    │
│  Register here          │
└─────────────────────────┘
```

## 🐛 Troubleshooting

### Không thấy nút Demo Mode?
→ Kiểm tra `DEMO_MODE = true` trong `auth.store.ts`

### Nhấn Demo Mode nhưng không đăng nhập?
→ Xem log trong Expo terminal

### Muốn thêm data demo?
→ Tạo mock data trong các API files

## 📚 Files đã thay đổi

1. **`toystore-mobile/src/store/auth.store.ts`**
   - Thêm `DEMO_MODE` constant
   - Thêm `DEMO_USER` và `DEMO_TOKEN`
   - Thêm function `loginDemo()`
   - Thêm `isDemoMode` state

2. **`toystore-mobile/src/screens/auth/LoginScreen.tsx`**
   - Thêm nút "Demo Mode"
   - Thêm function `handleDemoLogin()`
   - Thêm styles cho demo button

## 🎉 Kết quả

Bây giờ bạn có thể:
- ✅ Test app KHÔNG CẦN backend
- ✅ Demo cho khách hàng KHÔNG CẦN internet
- ✅ Develop UI KHÔNG LO lỗi network
- ✅ Chuyển đổi dễ dàng giữa Demo và Real mode

---

**Tạo bởi:** Kiro AI Assistant
**Ngày:** 17/04/2026
**Mục đích:** Đơn giản hóa authentication, tránh lỗi network
