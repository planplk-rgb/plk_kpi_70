@echo off
chcp 65001 >nul
cd /d "%~dp0.."
if exist .env goto :settings
if exist windows\settings.bat goto :convert
copy .env.example .env >nul
echo [PLK KPI] Created .env - set the passwords, save, then run this file again.
notepad .env
goto :end
:convert
rem Releases before 1.3.0 kept these values in windows\settings.bat: move them into .env once
setlocal EnableDelayedExpansion
call windows\settings.bat
(for %%k in (DB_CLIENT DB_HOST DB_PORT DB_USER DB_PASSWORD DB_NAME DB_SSL DB_SSL_VERIFY DB_POOL DB_SKIP_SCHEMA DATA_DIR PORT ADMIN_USERNAME ADMIN_PASSWORD PUBLIC_READ ALLOW_REGISTER COOKIE_SECURE TRUST_PROXY PLK_ENV) do if defined %%k echo %%k="!%%k!") > .env
endlocal
echo [PLK KPI] Moved windows\settings.bat into .env - settings.bat is no longer used and can be deleted.
:settings
findstr /c:"CHANGE_ME" .env >nul && (echo [PLK KPI] Edit the passwords in .env first. & notepad .env & goto :end)
rem Port and label for the window title only - the server reads .env itself
set "SHOW_PORT=8080"
set "SHOW_ENV="
for /f "usebackq eol=# tokens=1,* delims==" %%a in (".env") do (
  if /i "%%a"=="PORT" set "SHOW_PORT=%%~b"
  if /i "%%a"=="PLK_ENV" set "SHOW_ENV=%%~b"
)
title PLK KPI 2570 [%SHOW_ENV%] port %SHOW_PORT%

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
echo [PLK KPI] %SHOW_ENV% - starting on port %SHOW_PORT% ...  Open http://localhost:%SHOW_PORT%
node server\server.js
echo [PLK KPI] Server stopped (exit code %errorlevel%).
:end
pause
