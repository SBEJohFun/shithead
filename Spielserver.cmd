@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo Bitte zuerst Node.js ab 22.16 mit npm installieren: https://nodejs.org/
  pause
  exit /b 1
)
if not exist "node_modules\typescript\bin\tsc" (
  echo Installiere TypeScript fuer den ersten Start ...
  call npm.cmd ci --ignore-scripts --no-audit --no-fund
  if errorlevel 1 goto failed
)
set "mode=lan"
node -e "process.exit(require('./package.json').scripts.cloudflare ? 0 : 1)"
if errorlevel 1 goto basic
choice /C 123 /N /T 10 /D 1 /M "[1] LAN / WLAN    [2] Nur hier    [3] Cloudflare   (Standard LAN) "
if errorlevel 255 goto failed
if errorlevel 3 (
  set "mode=cloudflare"
  goto start
)
goto selected
:basic
choice /C 12 /N /T 10 /D 1 /M "[1] LAN / WLAN    [2] Nur hier   (Standard LAN) "
if errorlevel 255 goto failed
:selected
if not errorlevel 1 exit /b 0
if errorlevel 2 set "mode=local"
:start
call npm.cmd run %mode%
if not errorlevel 1 exit /b 0
:failed
echo Spielserver konnte nicht gestartet werden. Siehe Meldung oben.
pause
exit /b 1
