# 🔧 Debug Tools - ToyStore

## 🚀 Scripts tự động phát hiện lỗi

### 1. Chẩn đoán lỗi (Diagnose)
```bash
cd toystore-mobile
npm run diagnose
```

**Kiểm tra:**
- ✅ IP máy tính
- ✅ IP trong code
- ✅ PostgreSQL
- ✅ Backend
- ✅ Expo

**Output:** Báo cáo chi tiết + hướng dẫn fix

### 2. Tự động fix (Auto-fix)
```bash
cd toystore-mobile
npm run auto-fix
```

**Tự động fix:**
- ✅ Cập nhật IP nếu thay đổi
- ✅ Khởi động PostgreSQL
- ⚠️ Backend/Expo cần restart thủ công

### 3. Cập nhật IP
```bash
cd toystore-mobile
npm run get-ip
```

**Tự động:**
- Phát hiện IP WiFi
- Cập nhật vào `client.ts`

## 🎯 Workflow khuyến nghị

**Khi gặp lỗi "Network Error":**

```bash
# Bước 1: Chẩn đoán
cd toystore-mobile
npm run diagnose

# Bước 2: Tự động fix
npm run auto-fix

# Bước 3: Restart Backend (terminal mới)
cd toystore-backend
npm run dev

# Bước 4: Restart Expo (terminal mới)
cd toystore-mobile
npx expo start --clear

# Bước 5: Quét QR code lại
```

## 📊 Ví dụ output

### Diagnose - Tất cả OK
```
✅ IP máy tính
✅ Cấu hình client.ts
✅ PostgreSQL
✅ Backend
✅ Expo

🎉 TẤT CẢ ĐỀU OK!
```

### Diagnose - Có vấn đề
```
✅ IP máy tính
❌ Cấu hình client.ts  ← IP không khớp!
✅ PostgreSQL
❌ Backend             ← Không chạy!
✅ Expo

⚠️  CÓ VẤN ĐỀ CẦN KHẮC PHỤC!

🔧 HÀNH ĐỘNG:
1. Cập nhật IP: npm run get-ip
2. Khởi động Backend: cd toystore-backend && npm run dev
3. Quét QR code lại
```

### Auto-fix
```
✅ Đã tự động fix 2 vấn đề!

🔔 CẦN LÀM THÊM:
   1. Restart Backend
   2. Restart Expo
   3. Quét QR code lại
```

## 📝 Files tạo ra

- `DIAGNOSTIC_REPORT.txt` - Báo cáo chi tiết (sau khi chạy diagnose)
- `toystore-mobile/TROUBLESHOOTING.md` - Hướng dẫn đầy đủ

## 💡 Tips

- Chạy `diagnose` trước khi hỏi
- Chạy `auto-fix` mỗi ngày
- Lưu `DIAGNOSTIC_REPORT.txt` để chia sẻ khi cần hỗ trợ

---

**Chi tiết:** Xem `toystore-mobile/TROUBLESHOOTING.md`
