#!/usr/bin/env bash
# B-150: infra/rate-limit-check.sh on a local stack: PASS with the shared value, FAIL when the API does not have it, and
# NOT PROVEN with the web app stopped. It also proves that the check changes no data except the rate limit counts.
# It needs Docker, uv, pnpm and Node. It uses the ports E2E_PORT_BASE (default 11000), +1 and +9. Run from the repo root:
#   bash tests/deploy/rate-limit-stack.sh
set -uo pipefail
set -m # Each server gets its own process group, so that stop also ends its children.
port=${E2E_PORT_BASE:-11000}
web=http://127.0.0.1:$port
api=http://127.0.0.1:$((port + 1))
db=rate-limit-check-db-$$
proof=$(python3 -c 'import secrets; print(secrets.token_hex(16))')
work=$(mktemp -d)
export DATABASE_URL="postgresql+psycopg://postgres@127.0.0.1:$((port + 9))/postgres"
web_pid="" api_pid="" status=0

stop() { [ -z "$1" ] || { kill -- "-$1"; wait "$1"; } 2> /dev/null; }
clean() {
  stop "$web_pid"
  stop "$api_pid"
  docker rm -f -v "$db" > /dev/null
  rm -rf "$work"
}
trap clean EXIT
give_up() {
  echo "The stack did not start: $1" >&2
  tail -20 "$work"/*.log >&2
  exit 1
}
answers() { # answers URL: wait until the URL gives 200.
  for _ in $(seq 60); do
    curl -sf -o /dev/null "$1" && return
    sleep 1
  done
  give_up "$1 does not answer"
}
start_api() { # start_api PROOF: with K_SERVICE, the API reads X-Forwarded-For of a direct client, as on Cloud Run.
  stop "$api_pid"
  (cd services/api && WEB_SERVER_PROOF=$1 K_SERVICE=local RATE_LIMIT_FACTOR=1 \
    exec uv run uvicorn app.main:app --host 127.0.0.1 --port "$((port + 1))") > "$work/api.log" 2>&1 &
  api_pid=$!
  answers "$api/health"
}
# All data except the counts. pg_dump writes a new random value in its two restrict lines at each run.
data() { docker exec "$db" pg_dump -U postgres --data-only --exclude-table=rate_limit_counts | grep -v restrict; }

check() { # check NAME EXIT_CODE RESULT: from empty counts, the check gives this result and changes no other data.
  local out code problem=""
  docker exec "$db" psql -qU postgres -c "delete from rate_limit_counts"
  data > "$work/before"
  out=$(bash infra/rate-limit-check.sh --local "$web" "$api" 2>&1)
  code=$?
  data > "$work/after"
  echo "--- $1"
  echo "$out"
  [ "$code" = "$2" ] || problem="exit code $code"
  [[ "$(tail -1 <<< "$out")" == "$3: "* ]] || problem="the result is not $3"
  grep -q "^COPY public.campaigns " "$work/before" || problem="no copy of the data"
  cmp -s "$work/before" "$work/after" || problem="the data changed"
  ! grep -q -e "$proof" -e 127.0.0.1 -e 198.51 -e 2001: <<< "$out" || problem="an address or the shared value in the output"
  if [ -z "$problem" ]; then echo "ok   $1: exit code $code"; else echo "FAIL $1: $problem"; status=1; fi
}

# The command of docs/abuse-controls.md for a different computer. Here its address is 127.0.0.1.
by_hand() { # by_hand LINE
  local command out
  command=$(grep '^curl .*species/suggestion' docs/abuse-controls.md)
  out=$(bash -c "${command//WEB_URL/$web}")
  if [ "$out" = "$1" ]; then echo "ok   the command by hand: $out"; else echo "FAIL the command by hand: '$out'"; status=1; fi
}

for used in "$port" "$((port + 1))"; do
  ! (exec 3<> "/dev/tcp/127.0.0.1/$used") 2> /dev/null || give_up "port $used is in use"
done
docker run -d --name "$db" -e POSTGRES_HOST_AUTH_METHOD=trust -p "127.0.0.1:$((port + 9)):5432" postgres:16 \
  > "$work/db.log" 2>&1 || give_up "Postgres"
for _ in $(seq 60); do
  docker exec "$db" pg_isready -qh 127.0.0.1 && break
  sleep 1
done
(cd services/api && uv run alembic upgrade head && uv run python -m app.seed) > "$work/seed.log" 2>&1 || give_up "the seed"
pnpm --filter @pawkind/web build > "$work/build.log" 2>&1 || give_up "the build of the web app"
(cd apps/web && WEB_SERVER_PROOF=$proof API_URL=$api \
  exec node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port "$port") > "$work/web.log" 2>&1 &
web_pid=$!

start_api "$proof"
answers "$web/en"
check "the web app and the API have the shared value" 0 PASS
by_hand 'Not a valid image"} 422'
start_api ""
check "the API does not have the shared value" 1 FAIL
by_hand 'Too many requests"} 429'
stop "$web_pid"
web_pid=""
check "the web app is stopped" 2 "NOT PROVEN"
by_hand ""
exit $status
