@echo off
chcp 65001 >nul
title Korean Dude Cookin - writer
cd /d "%~dp0"
if not exist node_modules (
  echo Installing for the first time...
  call npm.cmd install --no-audit --no-fund
)
node server.mjs --open
pause
