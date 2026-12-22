#!/bin/sh
# The command of the API image: the AI draft worker of services/workflows and the API (B-81).
# The worker uses the same database settings as the API. When it stops, it starts again after 2 s.
# On Cloud Run, the worker has CPU only during a request; the draft requests wait for it.
(
  cd /app/workflows || exit 1
  while true; do
    PYTHONPATH=/app /app/workflows/.venv/bin/python -m workflows
    sleep 2
  done
) &
exec uvicorn app.main:app --no-access-log --host 0.0.0.0 --port "$PORT"
