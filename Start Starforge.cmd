@echo off
setlocal
cd /d "%~dp0"
where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 from https://nodejs.org and reopen this launcher.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd ci
  if errorlevel 1 (
    echo Installation failed. Check your internet connection and Node.js version.
    pause
    exit /b 1
  )
)
echo Keep this window open while playing. Press Ctrl+C to stop.
call npm.cmd run build
if errorlevel 1 (
  echo Build failed. Check the Node.js version and run npm ci.
  pause
  exit /b 1
)
call npm.cmd run preview -- --host localhost --port 4173 --strictPort --open
if errorlevel 1 pause
