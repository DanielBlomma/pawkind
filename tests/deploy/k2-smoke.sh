#!/usr/bin/env bash
# B-25 criterion 2: infra/smoke-check.sh passes on the running images and fails on a broken app.
# Start the images first (README, "Container images"). Run from the repo root:
#   B25_ENV=path/to/env bash tests/deploy/k2-smoke.sh
# B25_ENV gives the ports (WEB_IMAGE_PORT, API_IMAGE_PORT). The test also uses WEB_IMAGE_PORT + 3 and + 4.
# B25_OVERRIDE is an optional compose file.
# Each case stops or breaks one part and starts it again. The test fails when a case gives the wrong result.
set -uo pipefail
env_file=${B25_ENV:-.env}
set -a
# shellcheck source=/dev/null
. "$env_file"
set +a
web=http://127.0.0.1:$WEB_IMAGE_PORT
api=http://127.0.0.1:$API_IMAGE_PORT
broken_port=$((WEB_IMAGE_PORT + 3))
project=${B25_PROJECT:-b25t}
compose() { docker compose -p "$project" --env-file "$env_file" -f docker-compose.yml ${B25_OVERRIDE:+-f "$B25_OVERRIDE"} --profile images "$@"; }
web_image=$(compose config --images | grep -v -e postgres -e api | head -1)
status=0

smoke() { sh infra/smoke-check.sh "$1" "${2:-$api}" >/dev/null 2>&1; }
expect() { # expect pass|fail NAME WEB_URL
  if smoke "$3"; then got=pass; else got=fail; fi
  if [ "$got" = "$1" ]; then echo "ok   $2: $got"; else echo "FAIL $2: expected $1, got $got"; status=1; fi
}
wait_web() { for _ in $(seq 1 30); do curl -sf -o /dev/null "$1/en" && return; sleep 1; done; }
# A second web container from the same image, with a shell command before the server.
broken_web() {
  docker rm -f b25t-broken >/dev/null 2>&1
  docker run -d --name b25t-broken --network "${project}_default" -p "127.0.0.1:$broken_port:8080" \
    -e API_URL="${2:-http://api:8080}" --entrypoint sh "$web_image" -c "$1 exec node apps/web/server.js" >/dev/null
  wait_web "http://127.0.0.1:$broken_port"
}

expect pass "all images up" "$web"

compose stop api >/dev/null 2>&1
expect fail "API stopped" "$web"
compose start api >/dev/null 2>&1; sleep 3

compose stop postgres >/dev/null 2>&1
expect fail "database stopped" "$web"
compose start postgres >/dev/null 2>&1; sleep 5

compose stop web >/dev/null 2>&1
expect fail "web stopped" "$web"
compose start web >/dev/null 2>&1; wait_web "$web"

broken_web "" "http://api:9"
expect fail "web with API_URL on a closed port" "http://127.0.0.1:$broken_port"
# B-136: each main page, broken in different ways. The web app without the API gives the real load errors.
python3 -I tests/deploy/smoke-pages.py "$web" "$api" "http://127.0.0.1:$broken_port" $((WEB_IMAGE_PORT + 4)) || status=1
broken_web "rm -f apps/web/.next/static/chunks/*.css;"
expect fail "web without its CSS files" "http://127.0.0.1:$broken_port"
broken_web "rm -f apps/web/.next/static/chunks/*.js;"
expect fail "web without its JavaScript files" "http://127.0.0.1:$broken_port"
broken_web "rm -rf apps/web/public/*;"
expect fail "web without its public images" "http://127.0.0.1:$broken_port"
docker rm -f b25t-broken >/dev/null 2>&1

# Each deploy runs migrate-and-seed.sh again. A second run must pass and add no duplicates.
count() { compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc \
  "select (select count(*) from campaigns) || '/' || (select count(*) from donation_simulations)"; }
before=$(count)
if compose run --rm -T api ./migrate-and-seed.sh >/dev/null 2>&1 && [ "$(count)" = "$before" ]; then
  echo "ok   second migrate-and-seed: exit 0, campaigns/donations $before"
else echo "FAIL second migrate-and-seed: exit not 0 or the counts changed ($before -> $(count))"; status=1; fi

expect pass "all images up again" "$web"
exit $status
