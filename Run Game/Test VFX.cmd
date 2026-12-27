@echo off
cd /d "%~dp0..\Game" || exit /b 1
call npm.cmd run dev -- --open "/?vfx"
if errorlevel 1 pause
