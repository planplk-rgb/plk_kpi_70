@echo off
chcp 65001 >nul
cd /d "%~dp0.."
if not exist windows\settings.bat (
  copy windows\settings.example.bat windows\settings.bat >nul
  echo [PLK KPI] Created windows\settings.bat - set the passwords, save, then run this file again.
  notepad windows\settings.bat
  goto :end
)
call windows\settings.bat
findstr /c:"CHANGE_ME" windows\settings.bat >nul && (echo [PLK KPI] Edit the passwords in windows\settings.bat first. & notepad windows\settings.bat & goto :end)
title PLK KPI 2570 [%PLK_ENV%] port %PORT%

where node >nul 2>nul || (echo [PLK KPI] Node.js not found. Install Node.js 24 LTS from https://nodejs.org & goto :end)
rem Install or refresh packages when missing or after an update changed package-lock.json
if not exist node_modules\.package-lock.json goto :install
fc /b package-lock.json node_modules\.plk-lock >nul 2>nul || goto :install
goto :run
:install
echo [PLK KPI] Installing packages...
call npm ci --omit=dev || (echo [PLK KPI] npm install failed & goto :end)
copy /y package-lock.json node_modules\.plk-lock >nul
:run
echo [PLK KPI] %PLK_ENV% - starting on port %PORT% ...  Open http://localhost:%PORT%
node server\server.js
echo [PLK KPI] Server stopped (exit code %errorlevel%).
:end
pause
