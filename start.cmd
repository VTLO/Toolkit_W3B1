@echo off
REM VTLO Toolkit W3B1 - local server
cd /d "%~dp0"
node server\server.js %*
