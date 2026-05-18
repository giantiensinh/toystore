# 📱 Hướng dẫn chạy ToyStore trên điện thoại thật

## ⚠️ Tại sao bị lỗi "Network Error"?

Khi chạy app trên **điện thoại thật**, bạn thấy lỗi **"Network Error"** vì:

### 🔍 Nguyên nhân chính:
1. **App được code cho Android Emulator**: Mặc định app dùng địa chỉ `10.0.2.2` - đây là địa chỉ đặc biệt chỉ hoạt động trên **Android Emulator**, không hoạt động trên điện thoại thật
2. **Điện thoại thật cần IP WiFi thật**: Khi dùng điện thoại thật, phải dùng địa chỉ IP thật của máy tính trong mạng WiFi (ví dụ: `192.168.50.133`)
3. **Expo cache**: Ngay cả khi đã sửa code, Expo có thể vẫn dùng code cũ từ cache

### 💡 Hiểu đơn giản:
- **Emulator**: Giống như "máy ảo" chạy trong máy tính → dùng `10.0.2.2` để truy cập máy chủ
- **Điện thoại thật**: Là thiết bị riêng biệt trong mạng WiFi → phải dùng IP thật như `192.168.50.133`

Giống như bạn không thể gọi "localhost" từ điện thoại để truy cập máy tính, bạn cũng không thể dùng `10.0.2.2` trên điện thoại thật!

## ✅ Giải pháp cho trường hợp của bạn

### 📋 Tình trạng hiện tại:
- ✅ **IP đã đúng**: `192.168.50.133` đã được cấu hình trong code
- ✅ **Backend đã chạy**: Port 3000 đang hoạt động (lỗi `EADDRINUSE` chứng tỏ backend đang chạy)
- ✅ **Kết nối mạng OK**: netstat đã show điện thoại (`192.168.50.153`) đã kết nối tới backend
- ❌ **Vấn đề**: Expo app vẫn dùng code cũ từ cache

### 🔧 Giải pháp (CHỈ 1 BƯỚC!)

**Backend đã chạy rồi, KHÔNG CẦN khởi động lại!** Chỉ cần restart Expo với cache cleared:

```bash
# Mở terminal trong thư mục toystore-mobile
cd toystore-mobile

# Stop Expo nếu đang chạy (nhấn Ctrl+C)
# Sau đó chạy lệnh này:
npx expo start --clear
```

**Giải thích**: 
- Flag `--clear` sẽ xóa cache của Expo
- Expo sẽ rebuild app với cấu hình IP mới (`192.168.50.133`)
- Sau khi thấy QR code, quét lại trên điện thoại hoặc nhấn `r` trong terminal để reload app

### 📱 Sau khi Expo khởi động:
1. Quét QR code lại trên điện thoại (hoặc nhấn `r` trong terminal Expo)
2. Đợi app load xong
3. Thử đăng ký lại - lần này sẽ thành công! ✅

---

## 📚 Hướng dẫn đầy đủ (cho lần sau hoặc máy khác)

### Bước 1: Lấy địa chỉ IP máy tính

#### Cách 1: Dùng script tự động (Khuyến nghị)
```bash
cd toystore-mobile
npm run get-ip
```

Script sẽ hiển thị IP của bạn, ví dụ:
```
✅ Địa chỉ IP máy tính của bạn:
   192.168.50.133

📝 Cập nhật file src/api/client.ts:
   const LOCAL_IP = '192.168.50.133';
```

#### Cách 2: Lấy thủ công
**Trên Windows:**
1. Mở **Settings** → **Network & Internet** → **Wi-Fi** → Click vào tên WiFi đang kết nối
2. Cuộn xuống tìm **"IPv4 address"**
3. Hoặc mở **Command Prompt** (CMD) và gõ: `ipconfig`
4. Tìm dòng **"IPv4 Address"** trong phần **"Wireless LAN adapter Wi-Fi"**
5. Ví dụ: `192.168.50.133`

**Trên macOS/Linux:**
1. Mở **Terminal**
2. Gõ: `ifconfig` hoặc `ip addr`
3. Tìm IP trong phần `en0` (WiFi)

### Bước 2: Cập nhật IP trong code

Mở file `toystore-mobile/src/api/client.ts` và thay đổi dòng:

```typescript
const LOCAL_IP = '192.168.50.133'; // ← THAY ĐỔI IP NÀY!
```

Thay `192.168.50.133` bằng **IP máy tính của bạn** từ Bước 1.

### Bước 3: Khởi động Backend và App

#### 3.1. Khởi động Backend (nếu chưa chạy)
```bash
cd toystore-backend
npm run dev
```

Bạn sẽ thấy:
```
🚀 ToyStore API Server is running on port 3000
📱 Để kết nối từ điện thoại thật, dùng IP máy tính thay vì localhost
   Ví dụ: http://192.168.50.133:3000/api/v1
```

**Lưu ý**: Nếu thấy lỗi `EADDRINUSE` → Backend đã chạy rồi, không cần làm gì!

#### 3.2. Khởi động lại Expo với cache cleared
```bash
cd toystore-mobile
npx expo start --clear
```

Quét QR code lại trên điện thoại và test!

## 🧪 Kiểm tra kết nối (Tùy chọn)

Nếu muốn chắc chắn backend hoạt động trước khi test app:

1. Mở **trình duyệt trên điện thoại**
2. Truy cập: `http://192.168.50.133:3000/health`
3. Nếu thấy response JSON như này → Kết nối thành công! ✅
   ```json
   {
     "success": true,
     "message": "ToyStore API is running"
   }
   ```

**Lưu ý**: Thay `192.168.50.133` bằng IP máy tính của bạn nếu khác.

## ❗ Checklist nếu vẫn lỗi

- [ ] Máy tính và điện thoại **cùng mạng WiFi** (cùng tên WiFi "Tang 3C")
- [ ] Backend đang chạy - kiểm tra bằng cách mở `http://192.168.50.133:3000/health` trên trình duyệt điện thoại
- [ ] Đã cập nhật đúng IP trong `toystore-mobile/src/api/client.ts` (dòng `const LOCAL_IP = '192.168.50.133';`)
- [ ] Đã restart Expo với flag `--clear`: `npx expo start --clear`
- [ ] Đã reload app trên điện thoại (nhấn `r` trong terminal Expo hoặc quét QR code lại)
- [ ] Firewall Windows không chặn port 3000 (xem hướng dẫn bên dưới)
- [ ] Tắt VPN nếu đang bật trên máy tính hoặc điện thoại

## 🔥 Kiểm tra Firewall (Windows)

Nếu vẫn không kết nối được:

1. Mở **Windows Defender Firewall**
2. Chọn **"Allow an app through firewall"**
3. Tìm **Node.js** và đảm bảo cả **Private** và **Public** đều được tick ✅
4. Hoặc tạo rule mới cho port 3000:
   - Inbound Rules → New Rule
   - Port → TCP → 3000
   - Allow the connection

## 📝 Lưu ý quan trọng

1. **IP có thể thay đổi**: Mỗi khi:
   - Đổi mạng WiFi khác
   - Khởi động lại router
   - Khởi động lại máy tính
   
   → IP máy tính có thể thay đổi → cần chạy lại `npm run get-ip` và cập nhật code

2. **Cấu hình tự động**: Code đã được cấu hình để tự động phát hiện môi trường:
   - **Android Emulator** → dùng `10.0.2.2` (địa chỉ đặc biệt cho emulator)
   - **iOS Simulator** → dùng `localhost` (simulator chạy trong máy Mac)
   - **Điện thoại thật** (Android/iOS) → dùng IP WiFi bạn cấu hình (ví dụ: `192.168.50.133`)

3. **Tại sao cần `--clear`?**: 
   - Expo lưu cache để app load nhanh hơn
   - Khi thay đổi cấu hình (như IP), cache cũ có thể gây lỗi
   - Flag `--clear` xóa cache và rebuild app với cấu hình mới

4. **Production (khi deploy thật)**: 
   - Deploy backend lên server cloud (VPS, AWS, Heroku, Railway, v.v.)
   - Dùng domain name: `https://api.toystore.com`
   - Không cần lo về IP nữa vì domain luôn cố định

## 🎯 Tóm tắt cho trường hợp của bạn

**Tình trạng hiện tại:**
- ✅ IP đã đúng: `192.168.50.133`
- ✅ Backend đã chạy trên port 3000
- ✅ Mạng đã kết nối (netstat đã show kết nối từ điện thoại)
- ❌ App vẫn dùng code cũ từ cache

**Giải pháp ngay:**
```bash
cd toystore-mobile
npx expo start --clear
# Sau khi thấy QR code, nhấn 'r' để reload app trên điện thoại
```

**Tại sao bị lỗi "Network Error"?**
- App được code mặc định cho Android Emulator (dùng địa chỉ `10.0.2.2`)
- Địa chỉ `10.0.2.2` chỉ hoạt động trên emulator, không hoạt động trên điện thoại thật
- Điện thoại thật cần dùng IP WiFi thật của máy tính (`192.168.50.133`)
- Đã sửa code nhưng Expo vẫn dùng cache cũ → cần `--clear` để xóa cache

---

## 🎯 Ví dụ cụ thể với IP của bạn

IP máy tính của bạn là `192.168.50.133`:

1. **Backend** đang chạy tại:
   - `http://192.168.50.133:3000`

2. **Đã cập nhật trong `client.ts`:**
   ```typescript
   const LOCAL_IP = '192.168.50.133'; // ✅ Đã đúng!
   ```

3. **Test trên điện thoại:**
   - Mở browser trên điện thoại: `http://192.168.50.133:3000/health`
   - Nếu thấy `{"success":true,"message":"ToyStore API is running"}` → Backend OK! ✅

4. **Chạy app:**
   ```bash
   cd toystore-mobile
   npx expo start --clear
   # Nhấn 'r' trong terminal hoặc quét QR code lại
   ```

## 🆘 Cần trợ giúp?

Nếu vẫn gặp vấn đề, kiểm tra:
1. Console log trong Expo (xem có lỗi gì không)
2. Backend log (xem có request nào tới không)
3. Thử ping IP từ điện thoại (dùng app "Network Utilities")

---

**Chúc bạn thành công! 🎉**
