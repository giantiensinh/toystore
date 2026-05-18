# 🔍 Checklist Kiểm Tra Kết Nối - ToyStore Mobile

## 📋 Tình trạng hiện tại của bạn

Dựa vào thông tin đã kiểm tra:
- ✅ **Backend đang chạy**: Lỗi `EADDRINUSE` chứng tỏ port 3000 đã được sử dụng
- ✅ **IP đã đúng**: `192.168.50.133` đã được cấu hình trong code
- ✅ **Kết nối mạng OK**: netstat đã show kết nối từ điện thoại (`192.168.50.153`) tới backend
- ❌ **Vấn đề**: Expo app cần restart với cache cleared

## 🚀 Giải pháp ngay lập tức

**KHÔNG CẦN khởi động lại backend!** Chỉ cần:

```bash
cd toystore-mobile
npx expo start --clear
```

Sau khi thấy QR code, nhấn `r` trong terminal hoặc quét QR code lại trên điện thoại.

---

## 📚 Hướng dẫn kiểm tra từng bước (cho lần sau)

### Bước 1: Kiểm tra Backend có đang chạy không?

#### Cách 1: Kiểm tra bằng netstat (Windows)
```bash
netstat -ano | findstr :3000
```

**Kết quả mong đợi:**
```
TCP    0.0.0.0:3000           0.0.0.0:0              LISTENING       12345
TCP    192.168.50.133:3000    192.168.50.153:43326   TIME_WAIT       0
```

- Dòng đầu: Backend đang lắng nghe trên port 3000 ✅
- Dòng thứ hai: Có kết nối từ điện thoại (`192.168.50.153`) ✅

#### Cách 2: Thử khởi động backend
```bash
cd toystore-backend
npm run dev
```

**Nếu thấy:**
```
Error: listen EADDRINUSE: address already in use 0.0.0.0:3000
```
→ Backend đã chạy rồi! ✅ Không cần làm gì.

**Nếu thấy:**
```
🚀 ToyStore API Server is running on port 3000
📱 Để kết nối từ điện thoại thật, dùng IP máy tính thay vì localhost
   Ví dụ: http://192.168.50.133:3000/api/v1
```
→ Backend vừa khởi động thành công! ✅

### Bước 2: Test từ máy tính trước

Mở browser trên **máy tính**, truy cập:
```
http://localhost:3000/health
```

**Kết quả mong đợi:**
```json
{
  "success": true,
  "message": "ToyStore API is running"
}
```

Nếu thấy JSON này → Backend hoạt động bình thường! ✅

### Bước 3: Test từ điện thoại

Mở browser trên **điện thoại**, truy cập:
```
http://192.168.50.133:3000/health
```

**Thay `192.168.50.133` bằng IP máy tính của bạn!**

#### ✅ Nếu thấy JSON response:
```json
{
  "success": true,
  "message": "ToyStore API is running"
}
```
→ Kết nối từ điện thoại tới backend OK! Vấn đề là ở Expo cache.

**Giải pháp:**
```bash
cd toystore-mobile
# Stop Expo nếu đang chạy (Ctrl+C)
# Xóa cache và restart:
npx expo start --clear
# Nhấn 'r' để reload app trên điện thoại
```

#### ❌ Nếu không kết nối được (timeout hoặc "can't reach"):
→ Có thể Firewall đang chặn hoặc không cùng mạng WiFi!

**Kiểm tra:**
1. Máy tính và điện thoại có cùng mạng WiFi không? (cùng tên WiFi)
2. Firewall có chặn port 3000 không? (xem hướng dẫn bên dưới)

### Bước 4: Cấu hình Firewall (nếu cần)

**Chỉ làm bước này nếu Bước 3 không kết nối được từ điện thoại!**

#### Giải pháp Windows Firewall:

**Cách 1: Tạo Inbound Rule cho port 3000**

1. Nhấn **Windows + R**, gõ `wf.msc`, nhấn Enter
2. Click **"Inbound Rules"** (bên trái)
3. Click **"New Rule..."** (bên phải)
4. Chọn **"Port"** → Next
5. Chọn **"TCP"** → Specific local ports: **3000** → Next
6. Chọn **"Allow the connection"** → Next
7. Tick cả 3: **Domain, Private, Public** → Next
8. Name: **"Node.js ToyStore Backend"** → Finish

**Cách 2: Allow Node.js qua Firewall**

1. Mở **Windows Defender Firewall**
2. Click **"Allow an app or feature through Windows Defender Firewall"**
3. Click **"Change settings"** (cần quyền admin)
4. Click **"Allow another app..."**
5. Browse tới `C:\Program Files\nodejs\node.exe`
6. Add và tick cả **Private** và **Public**
7. Click OK

Sau đó restart backend và test lại từ điện thoại.

### Bước 5: Kiểm tra Expo log

Khi bạn mở app trên điện thoại, xem terminal Expo có log gì không:

**Log mong đợi:**
```
LOG  📡 API Base URL: http://192.168.50.133:3000/api/v1
```

**Nếu thấy IP đúng** (`192.168.50.133`) → Cấu hình OK! ✅

**Nếu thấy IP sai** (ví dụ: `10.0.2.2` hoặc `localhost`) → Expo đang dùng code cũ từ cache!

**Giải pháp:**
```bash
cd toystore-mobile
# Stop Expo (Ctrl+C)
# Clear cache và rebuild:
npx expo start --clear
# Nhấn 'r' để reload app trên điện thoại
```

### Bước 6: Kiểm tra Backend log

Khi bạn nhấn **Register** hoặc **Login** trên app, xem terminal Backend có log request không:

**Log mong đợi:**
```
POST /api/v1/auth/register 201 123ms
```
hoặc
```
POST /api/v1/auth/login 200 89ms
```

**Nếu thấy log** → Request đã tới backend! ✅

**Nếu không thấy log** → Request không tới backend → Vấn đề mạng/firewall hoặc Expo cache.

---

## 🆘 Troubleshooting nâng cao

### Vấn đề: Backend không khởi động được

**Lỗi: `EADDRINUSE: address already in use 0.0.0.0:3000`**

→ Port 3000 đã được sử dụng (backend đã chạy hoặc app khác đang dùng)

**Giải pháp 1: Tìm và tắt process đang dùng port 3000**
```bash
# Windows CMD:
netstat -ano | findstr :3000
# Tìm PID (số cuối cùng), ví dụ: 12345
# Tắt process:
taskkill /PID 12345 /F
```

**Giải pháp 2: Đổi port khác**
- Mở file `toystore-backend/.env`
- Thay đổi: `PORT=3001` (hoặc port khác)
- Cập nhật IP trong `toystore-mobile/src/api/client.ts`:
  ```typescript
  return `http://${LOCAL_IP}:3001/api/v1`; // Đổi 3000 thành 3001
  ```

### Vấn đề: Expo không reload code mới

**Triệu chứng:**
- Đã sửa code nhưng app vẫn chạy code cũ
- Log vẫn hiển thị IP cũ

**Giải pháp:**
```bash
cd toystore-mobile
# Stop Expo (Ctrl+C)
# Xóa toàn bộ cache:
npx expo start --clear
# Hoặc xóa cache thủ công:
rm -rf .expo
rm -rf node_modules/.cache
npx expo start
```

### Vấn đề: Không thể kết nối từ điện thoại

**Checklist:**
- [ ] Máy tính và điện thoại cùng mạng WiFi (cùng tên WiFi)
- [ ] Backend đang chạy (kiểm tra bằng `netstat -ano | findstr :3000`)
- [ ] IP trong code đúng với IP máy tính (chạy `ipconfig` để kiểm tra)
- [ ] Firewall không chặn port 3000
- [ ] Không bật VPN trên máy tính hoặc điện thoại
- [ ] Thử tắt Windows Defender Firewall tạm thời để test

### Vấn đề: IP máy tính thay đổi

**Nguyên nhân:**
- Khởi động lại router
- Khởi động lại máy tính
- Đổi mạng WiFi

**Giải pháp:**
```bash
cd toystore-mobile
# Lấy IP mới:
npm run get-ip
# Cập nhật IP trong src/api/client.ts
# Restart Expo:
npx expo start --clear
```
