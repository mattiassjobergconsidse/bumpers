@echo off
rem Starts Bumpers. The first time it also downloads what the game needs.
cd /d "%~dp0"
call pnpm install
if errorlevel 1 pause & exit /b 1
call pnpm dev
