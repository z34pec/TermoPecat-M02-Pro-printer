@echo off
setlocal

echo ========================================================
echo   TermoPecat - Windows 11 EXE Build Script
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js is not installed on this computer.
    echo Download LTS version from: https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] Installing base packages (npm install)...
call npm install --legacy-peer-deps
if errorlevel 1 (
    echo [ERROR] npm install failed.
    pause
    exit /b 1
)

echo.
echo [2/4] Installing Electron and Electron Builder...
call npm install --save-dev electron electron-builder --legacy-peer-deps
if errorlevel 1 (
    echo [ERROR] Failed to install Electron packages.
    pause
    exit /b 1
)

echo.
echo [3/4] Building web bundle (Vite production build)...
set "ELECTRON_BUILD=true"
call npm run build
if errorlevel 1 (
    echo [ERROR] Vite build failed.
    pause
    exit /b 1
)

echo.
echo [4/4] Packaging Windows 11 EXE installer and portable EXE...
call npx electron-builder --win --config electron-builder.json
if errorlevel 1 (
    echo [ERROR] electron-builder failed.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo   DONE! Your EXE files are inside the "release" folder:
echo     - TermoPecat-*-Setup-win11.exe (Installer)
echo     - TermoPecat-*-Portable-win11.exe (Portable)
echo ========================================================
if exist release explorer release
pause
