@echo off
title CodeGlyph Studio v3.0 Ultimate Launcher
echo Starting CodeGlyph Studio v3.0...

if exist "backend\.venv\Scripts\python.exe" (
    set "PY_BIN=backend\.venv\Scripts\python.exe"
) else (
    set "PY_BIN=python"
)

start "CodeGlyph Frontend (Vite)" cmd /k "cd frontend && npm run dev"
timeout /t 4 /nobreak >nul

echo Launching Native Desktop Window + Python Backend...
"%PY_BIN%" backend\desktop_app.py
