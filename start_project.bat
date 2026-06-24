@echo off
title Smart Clinic Queue Management Launcher
echo =======================================================
echo   Smart Clinic Queue Management System Launcher (Windows)
echo =======================================================
echo.

:: Check backend folder
if not exist "backend" (
    echo [ERROR] backend/ folder not found! Please run this script from the workspace root.
    pause
    exit /b
)

:: Check frontend folder
if not exist "frontend" (
    echo [ERROR] frontend/ folder not found! Please run this script from the workspace root.
    pause
    exit /b
)

echo [INFO] Starting backend server in a new window...
start cmd /k "title Clinic Queue Backend && cd backend && echo Running backend... && npm.cmd run dev || npm.cmd start"

echo [INFO] Starting frontend dev server in a new window...
start cmd /k "title Clinic Queue Frontend && cd frontend && echo Running frontend... && npm.cmd run dev"

echo.
echo =======================================================
echo   Servers are launching in separate windows!
echo   Backend:  http://localhost:5000
echo   Frontend: http://localhost:5173 (or next free port)
echo =======================================================
echo.
pause
