@echo off
chcp 65001 >nul
title PLK KPI 2570
cd /d "%~dp0.."

rem ===================== SETTINGS (edit these) =====================
rem  Use letters and digits only in passwords (avoid % ^ & ! " characters)
set "DB_CLIENT=mysql"
set "DB_HOST=127.0.0.1"
rem  CAMPP MySQL listens on 3307 (see the Services page in CAMPP)
set "DB_PORT=3307"
set "DB_USER=plk_kpi"
set "DB_PASSWORD=CHANGE_ME_DB_PASSWORD"
set "DB_NAME=plk_kpi"
rem  Web port for PLK KPI (CAMPP already uses 8080 and 9000)
set "PORT=8090"
rem  First super administrator (used only when no super admin exists yet)
set "ADMIN_USERNAME=admin"
set "ADMIN_PASSWORD=CHANGE_ME_ADMIN_PASSWORD"
set "PUBLIC_READ=1"
set "ALLOW_REGISTER=1"
rem ================================================================

where node >nul 2>nul || (echo [PLK KPI] Node.js not found. Install Node.js 24 LTS from https://nodejs.org & goto :end)
if not exist node_modules\mysql2 (
  echo [PLK KPI] Installing packages for the first time...
  call npm ci --omit=dev || (echo [PLK KPI] npm install failed & goto :end)
)
echo [PLK KPI] Starting on port %PORT% ...  Open http://localhost:%PORT%
node server\server.js
echo [PLK KPI] Server stopped (exit code %errorlevel%).
:end
pause
