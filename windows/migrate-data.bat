@echo off
chcp 65001 >nul
rem Creates the database and tables, then imports the data moved from the claude.ai version
rem (migrate\plk-kpi-migrate-20261028.json). Run once, before the first start.
cd /d "%~dp0.."
if not exist windows\settings.bat (echo [PLK KPI] Run windows\start-plk-kpi.bat once first to create windows\settings.bat & goto :end)
call windows\settings.bat
where node >nul 2>nul || (echo [PLK KPI] Node.js not found. Install Node.js 24 LTS from https://nodejs.org & goto :end)
if not exist node_modules\mysql2 (call npm ci --omit=dev || goto :end)
set "FILE=%~1"
if "%FILE%"=="" set "FILE=migrate\plk-kpi-migrate-20261028.json"
echo [PLK KPI] Importing %FILE% into %DB_USER%@%DB_HOST%:%DB_PORT%/%DB_NAME% ...
node scripts\import-backup.js "%FILE%"
if errorlevel 1 (echo [PLK KPI] Import did not complete - see the message above.) else (echo [PLK KPI] Done. Start the system with windows\start-plk-kpi.bat)
:end
pause
