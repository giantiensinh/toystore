@echo off
echo ========================================
echo KHOI DONG LAI BACKEND TOYSTORE
echo ========================================
echo.

echo [1/4] Tat backend cu...
taskkill /F /IM node.exe /FI "WINDOWTITLE eq *toystore-backend*" 2>nul
if %ERRORLEVEL% EQU 0 (
    echo ✅ Da tat backend cu
) else (
    echo ⚠️  Khong tim thay backend cu hoac da tat roi
)
timeout /t 2 /nobreak >nul

echo.
echo [2/4] Kiem tra PostgreSQL...
docker ps | findstr toystore-postgres >nul
if %ERRORLEVEL% EQU 0 (
    echo ✅ PostgreSQL dang chay
) else (
    echo ⚠️  PostgreSQL khong chay, dang khoi dong...
    docker-compose up -d
    timeout /t 5 /nobreak >nul
    echo ✅ PostgreSQL da khoi dong
)

echo.
echo [3/4] Chay migrations...
cd toystore-backend
call npm run prisma:generate
call npm run prisma:migrate

echo.
echo [4/4] Khoi dong backend...
echo.
echo ========================================
echo BACKEND DANG CHAY...
echo Nhan Ctrl+C de dung
echo ========================================
echo.
call npm run dev
