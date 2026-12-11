@echo off
chcp 65001 >nul
cd /d "%~dp0..\.."
echo 레시피 글을 점검하고 있어요...
call npm.cmd run check --silent
echo.
pause
