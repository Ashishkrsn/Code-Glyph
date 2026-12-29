#!/usr/bin/env bash
set -e
echo "Starting CodeGlyph Studio v3.0..."

PY_BIN="python3"
if [ -x "backend/.venv/bin/python" ]; then
  PY_BIN="backend/.venv/bin/python"
fi

(cd frontend && npm run dev) &
FRONT_PID=$!

sleep 3
"$PY_BIN" backend/desktop_app.py

kill $FRONT_PID 2>/dev/null || true
