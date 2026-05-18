@echo off
echo ========================================
echo TAT BACKEND CU (PID 5596)
echo ========================================
echo.
echo Dang tat process...
taskkill /F /PID 5596
echo.
if %ERRORLEVEL% EQU 0 (
    echo ✅ Da tat backend cu thanh cong!
) else (
    echo ❌ Khong the tat backend!
    echo Vui long chay file nay voi quyen Administrator:
    echo - Chuot phai vao file KILL_BACKEND.bat
    echo - Chon "Run as administrator"
)
echo.
pause
