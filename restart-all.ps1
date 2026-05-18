# Script tự động restart ToyStore (Backend + Mobile)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "RESTART TOYSTORE - Backend + Mobile" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Bước 1: Khởi động PostgreSQL
Write-Host "[1/5] Khoi dong PostgreSQL..." -ForegroundColor Yellow
docker-compose up -d
Start-Sleep -Seconds 3

# Bước 2: Kiểm tra PostgreSQL
Write-Host ""
Write-Host "[2/5] Kiem tra PostgreSQL..." -ForegroundColor Yellow
$postgres = netstat -ano | Select-String ":5432"
if ($postgres) {
    Write-Host "✅ PostgreSQL dang chay!" -ForegroundColor Green
} else {
    Write-Host "❌ PostgreSQL khong chay!" -ForegroundColor Red
    Write-Host "Vui long kiem tra Docker Desktop" -ForegroundColor Red
    pause
    exit
}

# Bước 3: Tắt backend cũ (nếu có)
Write-Host ""
Write-Host "[3/5] Tat backend cu..." -ForegroundColor Yellow
$backend = netstat -ano | Select-String ":3000" | Select-String "LISTENING"
if ($backend) {
    $pid = ($backend -split '\s+')[-1]
    Write-Host "Tim thay backend dang chay (PID: $pid)" -ForegroundColor Yellow
    Write-Host "Vui long tat thu cong (Ctrl+C trong terminal backend)" -ForegroundColor Yellow
    Write-Host "Hoac chay: taskkill /PID $pid /F" -ForegroundColor Yellow
} else {
    Write-Host "✅ Khong co backend nao dang chay" -ForegroundColor Green
}

# Bước 4: Hướng dẫn khởi động backend
Write-Host ""
Write-Host "[4/5] Khoi dong Backend..." -ForegroundColor Yellow
Write-Host "Vui long mo terminal moi va chay:" -ForegroundColor Cyan
Write-Host "  cd toystore-backend" -ForegroundColor White
Write-Host "  npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "Nhan phim bat ky sau khi backend da khoi dong..." -ForegroundColor Yellow
pause

# Bước 5: Khởi động Expo
Write-Host ""
Write-Host "[5/5] Khoi dong Expo..." -ForegroundColor Yellow
Set-Location toystore-mobile
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npx expo start --clear"

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "HOAN THANH!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Tiep theo:" -ForegroundColor Cyan
Write-Host "1. Doi Expo hien thi QR code" -ForegroundColor White
Write-Host "2. Quet QR code tren dien thoai" -ForegroundColor White
Write-Host "3. Thu dang ky lai" -ForegroundColor White
Write-Host ""
Write-Host "Neu van loi, xem file: FIX_NETWORK_ERROR.md" -ForegroundColor Yellow
Write-Host ""
