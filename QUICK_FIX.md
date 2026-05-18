# ⚡ Quick Fix - Network Error

## 🎯 Vấn đề: Vẫn bị "Network Error"

**Nguyên nhân:** Backend cần restart để kết nối lại database

## 🚀 Giải pháp nhanh (3 lệnh)

### Terminal 1: Backend
```bash
cd toystore-backend
npm run dev
```

### Terminal 2: Expo  
```bash
cd toystore-mobile
npx expo start --clear
```

### Điện thoại
- Quét QR code lại
- Hoặc nhấn `r` trong terminal Expo
- Thử đăng ký lại ✅

## ✅ Đã làm xong

- ✅ PostgreSQL đã chạy (port 5432)
- ✅ IP đã đúng (`192.168.50.133`)
- ✅ Backend config đã đúng (`0.0.0.0:3000`)

## 🔍 Kiểm tra nhanh

**Test backend từ điện thoại:**
```
http://192.168.50.133:3000/health
```

Nếu thấy `{"success":true}` → OK! ✅

---

**Chi tiết:** Xem file `FIX_NETWORK_ERROR.md`
