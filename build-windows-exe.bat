@echo off
chcp 65001 >nul
setlocal EnableDelayedExpansion

echo ========================================================
echo   ТермоПечат — Градење на Windows 11 EXE датотека
echo ========================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ГРЕШКА] Node.js не е инсталиран на овој компјутер.
    echo Преземете ја LTS верзијата од: https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] Инсталирање на основни пакети (npm install)...
call npm install
if errorlevel 1 (
    echo [ГРЕШКА] Неуспешна инсталација на npm пакетите.
    pause
    exit /b 1
)

echo.
echo [2/4] Инсталирање на Electron и Electron Builder...
call npm install --save-dev electron electron-builder
if errorlevel 1 (
    echo [ГРЕШКА] Неуспешна инсталација на Electron алатките.
    pause
    exit /b 1
)

echo.
echo [3/4] Градење на апликацијата (Vite production build)...
set ELECTRON_BUILD=true
call npm run build
if errorlevel 1 (
    echo [ГРЕШКА] Грешка при компајлирање на проектот.
    pause
    exit /b 1
)

echo.
echo [4/4] Креирање на EXE инсталатор и Portable EXE за Windows 11...
call npx electron-builder --win --config electron-builder.json --c.extraMetadata.main=electron/main.cjs
if errorlevel 1 (
    echo [ГРЕШКА] Грешка при пакување во EXE датотека.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo   ГОТОВО! Вашите EXE датотеки се наоѓаат во папката:
echo   release\
echo     - TermoPecat-Setup.exe (Инсталатор со кратенка)
echo     - TermoPecat-Portable.exe (Пренослива верзија)
echo ========================================================
explorer release
pause
