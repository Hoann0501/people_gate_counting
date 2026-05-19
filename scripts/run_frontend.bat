@echo off
title People Gate Counting - Frontend
cd /d "%~dp0..\frontend"
echo.
echo ======================================
echo   Starting Frontend Dev Server
echo ======================================
echo.
echo Opening browser at http://localhost:5173
echo Press Ctrl+C to stop.
echo.
call npm run dev
pause
