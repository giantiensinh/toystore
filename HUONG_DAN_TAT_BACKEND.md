# 🔧 Hướng dẫn tắt Backend cũ

## ⚠️ Vấn đề

Backend cũ (PID 5596) đang giữ port 3000 nhưng đã crash.
Cần tắt process này để khởi động backend mới.

## ✅ Cách 1: Dùng file .bat (Dễ nhất)

1. Tìm file **`KILL_BACKEND.bat`** trong thư mục dự án
2. **Chuột phải** vào file
3. Chọn **"Run as administrator"** (Chạy với quyền quản trị viên)
4. Nhấn phím bất kỳ để đóng cửa sổ

## ✅ Cách 2: Dùng PowerShell

1. Nhấn **Windows + X**
2. Chọn **"Windows PowerShell (Admin)"** hoặc **"Terminal (Admin)"**
3. Chạy lệnh:
   ```powershell
   taskkill /F /PID 5596
   ```
4. Thấy "SUCCESS" → OK!

## ✅ Cách 3: Dùng Task Manager

1. Nhấn **Ctrl + Shift + Esc** để mở Task Manager
2. Chọn tab **"Details"**
3. Tìm process có **PID = 5596**
4. Chuột phải → **"End task"**
5. Confirm → OK!

## 🚀 Sau khi tắt xong

### Bước 1: Kiểm tra đã tắt chưa

```powershell
netstat -ano | findstr :3000
```

Nếu không thấy gì → Đã tắt thành công! ✅

### Bước 2: Khởi động backend mới

Mở terminal mới:

```bash
cd toystore-backend
npm run dev
```

### Bước 3: Test

Mở browser: `http://localhost:3000/health`

Phải thấy: `{"success":true}`

### Bước 4: Restart Expo

```bash
cd toystore-mobile
npx expo start --clear
```

### Bước 5: Quét QR code lại trên điện thoại

## 📝 Lưu ý

- **Cần quyền Administrator** để tắt process
- Nếu không tắt được, thử khởi động lại máy tính
- Hoặc đổi port backend sang 3001 (xem hướng dẫn bên dưới)

## 🔄 Phương án thay thế: Đổi port

Nếu không tắt được process, có thể đổi port:

**File: `toystore-backend/.env`**
```env
PORT=3001  # Đổi từ 3000 → 3001
```

**File: `toystore-mobile/src/api/client.ts`**
```typescript
const LOCAL_IP = '192.168.2.20';

const getApiUrl = (): string => {
  // ...
  return `http://${LOCAL_IP}:3001/api/v1`;  // Đổi 3000 → 3001
};
```

Sau đó:
1. Khởi động backend: `npm run dev` (sẽ chạy trên port 3001)
2. Restart Expo: `npx expo start --clear`
3. Quét QR code lại

---

**PID cần tắt:** 5596
**Lệnh:** `taskkill /F /PID 5596`
**File .bat:** `KILL_BACKEND.bat` (chuột phải → Run as administrator)
