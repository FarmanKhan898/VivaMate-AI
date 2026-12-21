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
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $root='%~dp0.'; $npm='%NPM_CMD%'; function Get-Listener([int]$port) { Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1 }; function Test-Http([string]$url) { try { $null=Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3; return $true } catch { return $false } }; try { $api='http://127.0.0.1:5000/api/health'; $listener=Get-Listener 5000; if($listener) { $owner=Get-CimInstance Win32_Process -Filter ('ProcessId = ' + $listener.OwningProcess); $current=$null; try{$current=Invoke-RestMethod -Uri $api -TimeoutSec 5}catch{}; if($owner.Name -eq 'node.exe' -and $owner.CommandLine -match 'server\.js' -and $current.message -eq 'VivaMate API and database are ready.') { Write-Host 'Restarting the existing VivaMate backend to reload backend/.env...'; Stop-Process -Id $listener.OwningProcess -Force; Start-Sleep -Seconds 1 } }; if(-not (Test-Http $api)) { if(Get-Listener 5000){throw 'Port 5000 is occupied by a process that is not a healthy VivaMate backend. Check its owner and stop it before retrying.'}; $backend=Join-Path $root 'backend'; New-Item -ItemType Directory -Path (Join-Path $backend 'data') -Force | Out-Null; Start-Process -FilePath $npm -ArgumentList @('run','dev') -WorkingDirectory $backend -WindowStyle Hidden -RedirectStandardOutput (Join-Path $backend 'data\backend-startup.log') -RedirectStandardError (Join-Path $backend 'data\backend-startup-error.log') | Out-Null }; $deadline=(Get-Date).AddSeconds(40); $ready=$false; do { try { $h=Invoke-RestMethod -Uri $api -TimeoutSec 3; if($h.database -eq 'connected') { if(-not $h.aiConfigured){throw 'GROQ_API_KEY was not loaded. Check backend/.env and restart.'}; $ready=$true; break } } catch { if($_.Exception.Message -match 'GROQ_API_KEY'){throw} }; Start-Sleep -Milliseconds 500 } while((Get-Date) -lt $deadline); if(-not $ready){throw 'Backend or MongoDB did not become ready. Check backend/data/backend-startup.log.'}; $front='http://127.0.0.1:5173/'; if(-not (Test-Http $front)) { if(Get-Listener 5173){throw 'Port 5173 is occupied but the VivaMate frontend did not respond. Check its process owner before retrying.'}; Start-Process -FilePath $npm -ArgumentList @('--prefix',(Join-Path $root 'client'),'run','dev','--','--host','0.0.0.0') -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root 'client\startup.log') -RedirectStandardError (Join-Path $root 'client\startup-error.log') | Out-Null }; $deadline=(Get-Date).AddSeconds(40); $frontReady=$false; do { if(Test-Http $front){$frontReady=$true;break};Start-Sleep -Milliseconds 500 } while((Get-Date) -lt $deadline); if(-not $frontReady){throw 'Frontend did not become ready. Check client/startup.log.'}; Write-Host 'VivaMate backend, MongoDB, and frontend are ready at http://localhost:5173/' } catch { Write-Error $_.Exception.Message; exit 1 }"
if errorlevel 1 goto :failed
echo Open http://localhost:5173/ in your browser.
exit /b 0

:failed
echo.
echo VivaMate could not start. Check your internet connection and try again.
pause
exit /b 1
