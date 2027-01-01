@echo off
rem Keeps the music bot running on Windows: restarts it 30 seconds after it crashes. Stop: close this window.
cd /d "%~dp0"
title NovaMusic
:loop
node index.js
if %errorlevel%==0 goto :eof
if %errorlevel%==3 goto :eof
echo Botul s-a oprit (cod %errorlevel%). Repornesc in 30 de secunde...
timeout /t 30 /nobreak >nul
goto loop
