@echo off
title PARALLEL
cd /d "%~dp0"
echo [PARALLEL] starting server + client...
echo [PARALLEL] http://localhost:5173 will open in about 8 seconds.
echo [PARALLEL] Close this window to stop the servers.
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 8; Start-Process 'http://localhost:5173'"
call npm run dev
