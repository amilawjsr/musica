@echo off
setlocal
title MUSICA - Surreal Music Visualization Studio
cd /d "%~dp0"

where python >nul 2>nul
if %errorlevel% neq 0 (
  echo Python 3 is required to run MUSICA.
  echo Please install Python 3 from https://www.python.org/downloads/ and check "Add Python to PATH".
  pause
  exit /b 1
)

set "PYTHONPATH=%~dp0;%PYTHONPATH%"
python -m musica_app.cli %*
pause
