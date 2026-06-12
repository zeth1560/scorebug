@echo off
setlocal

REM Move to this script's directory
cd /d "%~dp0"

echo.
echo =========================================
echo   Pickleball Scorebug One-Click Launch
echo =========================================
echo.

where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm was not found in PATH.
  echo Install Node.js from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo.
    echo ERROR: npm install failed.
    pause
    exit /b 1
  )
)

echo Starting scorebug server...
start "Pickleball Scorebug Server" cmd /k "cd /d "%~dp0" && npm start"

echo Waiting for server startup...
timeout /t 2 /nobreak >nul

echo Opening control and overlay pages...
start "" "http://localhost:5055/control"
start "" "http://localhost:5055/overlay"

echo.
echo Done. You can now use the control panel and OBS overlay.
echo.
endlocal
