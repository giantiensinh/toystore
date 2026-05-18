# ✅ Hướng Dẫn Sử Dụng Backend Thật - ToyStore

## 🎉 ĐÃ FIX XONG!

Backend ToyStore đã được cấu hình và đang chạy thành công.

---

## 📋 Thông Tin Cấu Hình

### Backend
- **Port**: `3001` (đổi từ 3000 vì Ollama đang chiếm port 3000)
- **URL Local**: `http://localhost:3001`
- **Health Check**: `http://localhost:3001/health`
- **API Endpoint**: `http://localhost:3001/api/v1`

### Mobile App
- **IP máy tính**: `192.168.50.133`
- **API URL**: `http://192.168.50.133:3001/api/v1`
- **Timeout**: 30 giây (đã tăng từ 10 giây)

---

## 🚀 Cách Chạy

### 1. Khởi động Backend (đã chạy rồi)

Backend đang chạy trong background. Nếu cần restart:

```bash
cd toystore-backend
npm run dev
```

Bạn sẽ thấy:
```
🚀 ToyStore API Server is running on port 3001
📝 Environment: development
🔗 Health check: http://localhost:3001/health
```

### 2. Khởi động Mobile App

```bash
cd toystore-mobile
npx expo start --clear
```

**Quan trọng**: Dùng `--clear` để xóa cache!

### 3. Quét QR Code trên điện thoại

- Mở Expo Go app trên điện thoại Android
- Quét QR code từ terminal
- App sẽ tự động kết nối với backend qua IP `192.168.50.133:3001`

---

## ✅ Kiểm Tra Kết Nối

### Từ máy tính:
```bash
curl http://localhost:3001/health
```

Kết quả mong đợi:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "...",
    "environment": "development"
  },
  "message": "ToyStore API is running"
}
```

### Từ điện thoại:
Mở browser trên điện thoại, truy cập:
```
http://192.168.50.133:3001/health
```

Nếu thấy JSON response → Kết nối OK! ✅

---

## 🔧 Các Thay Đổi Đã Thực Hiện

### 1. Backend (.env)
```env
PORT=3001  # Đổi từ 3000 → 3001
```

### 2. Mobile App (src/api/client.ts)
- ✅ IP tự động: `192.168.50.133`
- ✅ Port mới: `3001`
- ✅ Timeout tăng: `30000ms` (30 giây)
- ✅ Error messages tiếng Việt
- ✅ Better error handling

### 3. Error Messages
Khi có lỗi network, app sẽ hiển thị:
```
Không thể kết nối với server. Vui lòng kiểm tra:
1. Backend đang chạy (npm run dev)
2. IP trong client.ts đúng với IP máy tính
3. Điện thoại và máy tính cùng WiFi
4. Firewall không chặn port 3001
```

---

## 🐛 Troubleshooting

### Vấn đề: App báo "Network Error"

**Giải pháp:**

1. **Kiểm tra backend đang chạy:**
   ```bash
   curl http://localhost:3001/health
   ```

2. **Kiểm tra IP đúng chưa:**
   ```bash
   cd toystore-mobile
   npm run get-ip
   ```

3. **Restart Expo với cache cleared:**
   ```bash
   npx expo start --clear
   ```

4. **Kiểm tra firewall:**
   - Mở Windows Defender Firewall
   - Allow Node.js qua Private và Public networks

### Vấn đề: Backend không khởi động

**Lỗi: `EADDRINUSE: address already in use 0.0.0.0:3001`**

Port 3001 đang bị chiếm. Tìm và tắt process:

```bash
# Tìm process
netstat -ano | findstr :3001

# Tắt process (thay PID bằng số thực tế)
taskkill /PID <PID> /F
```

### Vấn đề: IP thay đổi

Khi đổi mạng WiFi hoặc restart router, IP có thể thay đổi.

**Giải pháp:**
```bash
cd toystore-mobile
npm run get-ip
npx expo start --clear
```

---

## 📱 Test Đăng Ký Tài Khoản

1. Mở app trên điện thoại
2. Nhấn "Đăng ký" (hoặc "Create Account")
3. Điền thông tin:
   - Họ và tên: `Test User`
   - Email: `test@example.com`
   - Mật khẩu: `12345678`
   - Số điện thoại: `0123456789`
4. Nhấn "Đăng ký"

**Kết quả mong đợi:**
- ✅ Tài khoản được tạo thành công
- ✅ Tự động đăng nhập
- ✅ Chuyển đến màn hình Home

**Nếu thấy lỗi:**
- Kiểm tra terminal backend có log request không
- Kiểm tra terminal Expo có log API call không

---

## 🎯 Tóm Tắt

✅ **Backend đang chạy**: Port 3001  
✅ **IP đã cập nhật**: 192.168.50.133  
✅ **Timeout đã tăng**: 30 giây  
✅ **Error handling**: Tiếng Việt, rõ ràng  
✅ **Sẵn sàng sử dụng**: Chạy `npx expo start --clear`

---

## 📞 Nếu Vẫn Gặp Vấn Đề

1. Đảm bảo máy tính và điện thoại **cùng mạng WiFi**
2. Tắt VPN nếu đang bật
3. Restart cả backend và Expo
4. Kiểm tra firewall không chặn port 3001

**Chúc bạn sử dụng app thành công! 🎉**
