@echo off
setlocal
cd /d "%~dp0"

set "NODE_CMD="
set "NPM_CMD="
for /f "delims=" %%I in ('where.exe node.exe 2^>nul') do if not defined NODE_CMD set "NODE_CMD=%%I"
for /f "delims=" %%I in ('where.exe npm.cmd 2^>nul') do if not defined NPM_CMD set "NPM_CMD=%%I"

if not defined NODE_CMD (
    echo Node.js was not found on PATH. Install Node.js 20.19 or newer, then reopen this terminal.
    goto :failed
)
if not defined NPM_CMD (
    echo npm.cmd was not found on PATH. Repair or reinstall the Node.js installation.
    goto :failed
)

"%NODE_CMD%" -e "const [major,minor]=process.versions.node.split('.').map(Number);process.exit(major>20||(major===20&&minor>=19)?0:1)"
if errorlevel 1 (
    echo Node.js 20.19 or newer is required by the Vite version in this project.
    goto :failed
)
echo Using Node.js at "%NODE_CMD%"
echo Using npm at "%NPM_CMD%"
call "%NPM_CMD%" --version
if errorlevel 1 goto :failed

echo Preparing MongoDB configuration...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\ensure-backend-config.ps1"
if errorlevel 1 goto :failed
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\ensure-mongodb.ps1"
if errorlevel 1 goto :failed

if not exist "%~dp0backend\node_modules\express" (
    echo Installing backend requirements...
    call "%NPM_CMD%" --prefix "%~dp0backend" ci
    if errorlevel 1 goto :failed
)

if not exist "%~dp0client\node_modules\vite" (
    echo Installing frontend requirements...
    call "%NPM_CMD%" --prefix "%~dp0client" ci
    if errorlevel 1 goto :failed
)

echo Starting VivaMate-AI backend...
echo Starting VivaMate-AI frontend...
 powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-project-services.ps1" -NpmPath "%NPM_CMD%" -ProjectRoot "%~dp0."
if errorlevel 1 goto :failed
echo Open http://localhost:5173/ in your browser.
exit /b 0

:failed
echo.
echo VivaMate could not start. Check your internet connection and try again.
pause
exit /b 1
