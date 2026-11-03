@echo off
chcp 65001 >nul
rem Update this installation from a newer plk-kpi-2570.zip.
rem Keeps windows\settings.bat, node_modules and the database untouched.
rem BEFORE running: stop the PLK KPI window, and download a backup (.json)
rem from Admin > History and backup.
cd /d "%~dp0.."
set "ZIP=%~1"
if "%ZIP%"=="" set /p "ZIP=Drag the new plk-kpi-2570.zip here and press Enter: "
set "ZIP=%ZIP:"=%"
if not exist "%ZIP%" (echo [PLK KPI] File not found: %ZIP% & goto :end)
set "TMP_DIR=%TEMP%\plk-kpi-update"
if exist "%TMP_DIR%" rmdir /s /q "%TMP_DIR%"
powershell -NoProfile -Command "Expand-Archive -LiteralPath '%ZIP%' -DestinationPath '%TMP_DIR%' -Force" || (echo [PLK KPI] Cannot extract the zip & goto :end)
set "SRC=%TMP_DIR%\plk-kpi"
if not exist "%SRC%\server\server.js" (echo [PLK KPI] This zip does not look like PLK KPI & goto :end)
for /f "usebackq delims=" %%v in (`powershell -NoProfile -Command "(Get-Content -Raw '%SRC%\package.json' | ConvertFrom-Json).version"`) do set "NEWVER=%%v"
echo [PLK KPI] Updating to version %NEWVER% ...
robocopy "%SRC%" "%CD%" /E /XD node_modules data .git /XF settings.bat /NFL /NDL /NJH /NJS >nul
if %errorlevel% GEQ 8 (echo [PLK KPI] Copy failed & goto :end)
rmdir /s /q "%TMP_DIR%"
echo [PLK KPI] Updated to %NEWVER%. Start the system again with windows\start-plk-kpi.bat
:end
pause
