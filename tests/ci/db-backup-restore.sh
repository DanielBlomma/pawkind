#!/usr/bin/env bash
# B-36: prove the backup, the restore and the migration rollback of the database. CI job "db-backup".
# It uses only its own PostgreSQL in Docker and never reads DATABASE_URL, so it cannot touch staging.
# Run from the repo root (needs Docker and uv): bash tests/ci/db-backup-restore.sh
# DB_CHECK_PORT (default 55432) and DB_CHECK_NAME (the container name) are optional.
set -euo pipefail
port=${DB_CHECK_PORT:-55432}
name=${DB_CHECK_NAME:-pawkind-dbcheck-$$}
server="postgresql+psycopg://pawkind:dbcheck@127.0.0.1:$port"
source_url="$server/source"
restored_url="$server/restored"
step=""
id=""
finish() {
  code=$?
  # Remove only the container that this script made, with its data volume.
  if [ -n "$id" ]; then docker rm -fv "$id" > /dev/null 2>&1 || true; fi
  if [ "$code" -ne 0 ]; then echo "FAIL step: $step (exit code $code)"; exit 1; fi
}
trap finish EXIT

run() { step=$1; echo "== STEP: $1"; }
db() { docker exec "$id" "$@"; }
api() { (cd services/api && uv run "$@"); }
check() { api python -m tests.backup.check "$@"; }
# The objects of a custom dump, without the header and the numeric ids of the archive.
objects() { db pg_restore --list "$1" | grep -v '^;' | sed -E 's/^[0-9]+; [0-9]+ [0-9]+ //' | sort; }

run "start PostgreSQL 16 in Docker (container $name, port $port)"
id=$(docker create --name "$name" -e POSTGRES_USER=pawkind -e POSTGRES_PASSWORD=dbcheck \
  -p "127.0.0.1:$port:5432" postgres:16)
docker start "$id" > /dev/null
for _ in $(seq 60); do db pg_isready -q -h 127.0.0.1 -U pawkind && break; sleep 1; done
db pg_isready -h 127.0.0.1 -U pawkind
db createdb -h 127.0.0.1 -U pawkind source
db createdb -h 127.0.0.1 -U pawkind restored

run "source: migrate to the newest revision and load the demo data"
DATABASE_URL=$source_url api alembic upgrade head
DATABASE_URL=$source_url api python -m app.seed

run "source: add records as the prototype adds them"
check add "$source_url"

run "backup: pg_dump of source"
db pg_dump -h 127.0.0.1 -U pawkind -Fc -f /tmp/source.dump source
db ls -l /tmp/source.dump

run "restore: pg_restore into the new empty database restored"
db pg_restore -h 127.0.0.1 -U pawkind --exit-on-error --no-owner -d restored /tmp/source.dump

run "compare: the same rows in each table"
check compare "$source_url" "$restored_url"

run "compare: the same database objects (tables, indexes, constraints, triggers, functions)"
db pg_dump -h 127.0.0.1 -U pawkind -Fc -f /tmp/restored.dump restored
# Separate assignments, so that set -e stops the script when a list fails.
source_objects=$(objects /tmp/source.dump)
restored_objects=$(objects /tmp/restored.dump)
diff <(echo "$source_objects") <(echo "$restored_objects")
echo "ok $(echo "$source_objects" | wc -l) objects are the same"

run "rollback: downgrade source one revision at a time to base"
DATABASE_URL=$source_url api alembic downgrade base
check empty "$source_url"

run "upgrade: upgrade source one revision at a time to the newest revision"
DATABASE_URL=$source_url api alembic upgrade head
DATABASE_URL=$source_url api alembic current

run "load the demo data again"
DATABASE_URL=$source_url api python -m app.seed
check demo "$source_url"

echo "PASS: backup, restore and migration rollback"
