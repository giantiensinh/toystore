@echo off
echo ========================================
echo RESTART TOYSTORE - Backend + Mobile
echo ========================================
echo.

echo [1/4] Dung PostgreSQL...
docker-compose up -d
timeout /t 3 /nobreak >nul

echo.
echo [2/4] Dung backend (port 3000)...
echo Vui long mo terminal moi va chay:
echo   cd toystore-backend
echo   npm run dev
echo.

echo [3/4] Cho 5 giay de backend khoi dong...
timeout /t 5 /nobreak

echo.
echo [4/4] Khoi dong Expo...
cd toystore-mobile
start cmd /k "npx expo start --clear"

echo.
echo ========================================
echo HOAN THANH!
echo ========================================
echo.
echo Tiep theo:
echo 1. Mo terminal moi va chay backend:
echo    cd toystore-backend
echo    npm run dev
echo.
echo 2. Quet QR code tren dien thoai
echo 3. Thu dang ky lai
echo.
pause
