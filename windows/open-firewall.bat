@echo off
rem Run as Administrator: allows other computers in the office network to open PLK KPI on port 8090
netsh advfirewall firewall add rule name="PLK KPI 2570 (TCP 8090)" dir=in action=allow protocol=TCP localport=8090
pause
