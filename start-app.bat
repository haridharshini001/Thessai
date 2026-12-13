@echo off
echo Starting TheesAI Backend...
start "TheesAI Backend" cmd /k "cd /d ""%~dp0backend"" && venv\Scripts\activate && python server.py"

timeout /t 3 /nobreak > nul

echo Starting TheesAI Frontend...
start "TheesAI Frontend" cmd /k "cd /d ""%~dp0frontend"" && npm start"

echo.
echo Both servers are starting!
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
pause
