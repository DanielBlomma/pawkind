#!/bin/sh
# Brings the database of DATABASE_URL to the newest schema and loads the demo fixtures.
# A second run adds no duplicates. Then it deletes the visit events that are older than 30
# days (docs/event-log.md). Each deploy runs this script before it deploys the API. The daily job
# purge in .github/workflows/deploy.yml runs only the deletion.
set -eu
alembic upgrade head
python -m app.seed
python -m app.events.purge
