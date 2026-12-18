#!/bin/sh
# Brings the database of DATABASE_URL to the newest schema and loads the demo fixtures.
# A second run adds no duplicates. The deploy runs it after each deploy.
set -eu
alembic upgrade head
python -m app.seed
