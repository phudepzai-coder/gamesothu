@echo off
setlocal
chcp 65001 >nul
title Dao Binh Minh - Push GitHub
pushd "%~dp0" || exit /b 1
node "push-github.mjs"
set "result=%errorlevel%"
popd
if not "%result%"=="0" (
  echo.
  echo Push failed. Check the message above.
  pause
) else (
  timeout /t 5 >nul 2>nul
)
exit /b %result%
