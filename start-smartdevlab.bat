@echo off
setlocal
title SmartDevLab Launcher

echo ============================================
echo   Starting SmartDevLab (Backend + Frontend)
echo ============================================
echo.

REM 1. Start Spring Boot Backend on port 8085
pushd "%~dp0backend"
start "SmartDevLab Backend (Port 8085)" cmd /k "mvnw.cmd spring-boot:run"
popd

REM 2. Install frontend packages if needed and start Vite on port 5173
pushd "%~dp0frontend"
if not exist "node_modules" (
    echo Installing frontend dependencies...
    call npm install
)
start "SmartDevLab Frontend (Port 5173)" cmd /k "npm run dev"
popd

REM 3. Open the application in your default browser
echo Waiting for servers to start...
timeout /t 6 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo SmartDevLab is launching:
echo   - Frontend: http://localhost:5173
echo   - Backend:  http://localhost:8085
echo Close the two opened terminal windows to stop the servers.
pause
