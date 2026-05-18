# Script restart backend ToyStore

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "RESTART BACKEND TOYSTORE" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Bước 1: Tìm và tắt process đang dùng port 3000
Write-Host "[1/3] Tim process dang dung port 3000..." -ForegroundColor Yellow

$connections = netstat -ano | Select-String ":3000" | Select-String "LISTENING"

if ($connections) {
    $connections | ForEach-Object {
        $line = $_.Line
        $pid = ($line -split '\s+')[-1]
        
        Write-Host "Tim thay process PID: $pid" -ForegroundColor Yellow
        
        try {
            Stop-Process -Id $pid -Force -ErrorAction Stop
            Write-Host "✅ Da tat process $pid" -ForegroundColor Green
        } catch {
            Write-Host "⚠️  Khong the tat process $pid (co the can quyen admin)" -ForegroundColor Yellow
        }
    }
} else {
    Write-Host "✅ Khong co process nao dang dung port 3000" -ForegroundColor Green
}

Write-Host ""

# Bước 2: Kiểm tra PostgreSQL
Write-Host "[2/3] Kiem tra PostgreSQL..." -ForegroundColor Yellow

$postgres = netstat -ano | Select-String ":5432" | Select-String "LISTENING"

if ($postgres) {
    Write-Host "✅ PostgreSQL dang chay" -ForegroundColor Green
} else {
    Write-Host "⚠️  PostgreSQL khong chay!" -ForegroundColor Red
    Write-Host "Dang khoi dong PostgreSQL..." -ForegroundColor Yellow
    docker-compose up -d
    Start-Sleep -Seconds 5
    Write-Host "✅ PostgreSQL da khoi dong" -ForegroundColor Green
}

Write-Host ""

# Bước 3: Khởi động backend
Write-Host "[3/3] Khoi dong backend..." -ForegroundColor Yellow
Write-Host ""

Set-Location toystore-backend

Write-Host "Dang khoi dong backend..." -ForegroundColor Cyan
Write-Host "Nhan Ctrl+C de dung backend" -ForegroundColor Yellow
Write-Host ""

# Chạy backend
npm run dev
