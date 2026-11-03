@echo off
rem ============ PLK KPI settings for THIS machine ============
rem  Copied to settings.bat on first run. settings.bat is never
rem  overwritten by an update, so each machine keeps its own values.
rem  Use letters and digits only in passwords (avoid % ^ & ! ").
set "DB_CLIENT=mysql"
set "DB_HOST=127.0.0.1"
rem  CAMPP MySQL = 3307, normal MySQL server = 3306
set "DB_PORT=3307"
set "DB_USER=plk_kpi"
set "DB_PASSWORD=CHANGE_ME_DB_PASSWORD"
set "DB_NAME=plk_kpi"
rem  Web port (CAMPP already uses 8080 and 9000)
set "PORT=8090"
rem  First super administrator (used only when no super admin exists yet)
set "ADMIN_USERNAME=admin"
set "ADMIN_PASSWORD=CHANGE_ME_ADMIN_PASSWORD"
set "PUBLIC_READ=1"
set "ALLOW_REGISTER=1"
rem  Label shown in the window title: TEST on this PC, PRODUCTION on the server
set "PLK_ENV=TEST"
