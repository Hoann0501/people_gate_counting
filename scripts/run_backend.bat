@echo off
title People Gate Counting - Backend
cd /d "%~dp0..\backend"
echo.
echo ======================================
echo   Starting Backend Server
echo ======================================
echo.
echo Press Ctrl+C to stop the server.
echo.
if exist .venv\Scripts\activate.bat (
    .venv\Scripts\activate.bat
) else (
    echo WARNING: Virtual environment not found.
    echo Run setup first: python -m venv .venv
    echo.
)
echo.
uvicorn main:app --reload --host 0.0.0.0 --port 8000
pause
