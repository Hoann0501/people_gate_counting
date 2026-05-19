@echo off
title People Gate Counting System
echo.
echo ================================================
echo   People Gate Counting System
echo   YOLO11 Realtime
echo ================================================
echo.

REM Start backend in a new window
echo [1/2] Starting Backend Server...
start "Backend Server" cmd /k "cd /d "%~dp0..\backend" && if exist .venv\Scripts\activate.bat (.venv\Scripts\activate.bat) else (echo NOTE: .venv not found, using global Python) && uvicorn main:app --reload --host 0.0.0.0 --port 8000"

REM Wait a moment for backend to start
timeout /t 3 /nobreak > nul

REM Start frontend
echo [2/2] Starting Frontend Dev Server...
start "Frontend Dev Server" cmd /k "cd /d "%~dp0..\frontend" && call npm run dev"

echo.
echo ================================================
echo   System Started!
echo ================================================
echo.
echo   Backend API:  http://localhost:8000
echo   API Docs:    http://localhost:8000/docs
echo   Frontend:    http://localhost:5173
echo.
echo   Close this window or press Ctrl+C to exit.
echo ================================================
echo.
pause
