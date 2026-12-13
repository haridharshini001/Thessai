@echo off
REM TheesAI - Backend & Frontend Startup Script for Windows
REM This script starts both the backend (Python/FastAPI) and frontend (React) servers

echo.
echo ============================================
echo   TheesAI - Full Stack Startup
echo ============================================
echo.

REM Get the project root directory
set PROJECT_ROOT=%~dp0

echo [1/4] Checking if ports are available...
netstat -ano | findstr ":8000" >nul 2>&1
if %errorlevel% equ 0 (
    echo WARNING: Port 8000 is already in use!
    echo Please close the existing backend server or use a different port.
    echo.
)

netstat -ano | findstr ":3000" >nul 2>&1
if %errorlevel% equ 0 (
    echo WARNING: Port 3000 is already in use!
    echo Please close the existing frontend server or use a different port.
    echo.
)

echo [2/4] Starting Backend Server...
echo Starting Python FastAPI backend on port 8000...
start "TheesAI Backend" cmd /k "cd /d "%PROJECT_ROOT%backend" && python -m venv venv 2>nul && call venv\Scripts\activate.bat && pip install -q -r requirements.txt 2>nul && echo. && echo Backend is starting... && python server.py"

REM Wait a bit for backend to start
timeout /t 5 /nobreak

echo.
echo [3/4] Starting Frontend Server...
echo Starting React frontend on port 3000...
start "TheesAI Frontend" cmd /k "cd /d "%PROJECT_ROOT%frontend" && npm start"

REM Wait for frontend to start
timeout /t 10 /nobreak

echo.
echo ============================================
echo   ✅ Servers Starting
echo ============================================
echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo.
echo Please wait for both terminals to show "Server running" messages.
echo You can open the browser manually if it doesn't auto-open.
echo.
echo To stop servers: Close these terminal windows
echo.
timeout /t 3 /nobreak
