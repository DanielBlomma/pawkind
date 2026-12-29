#!/usr/bin/env bash
# B-25 criterion 2: infra/smoke-check.sh passes on the running images and fails on a broken app.
# Start the images first (README, "Container images"). Run from the repo root:
#   B25_ENV=path/to/env bash tests/deploy/k2-smoke.sh
# B25_ENV gives the ports (WEB_IMAGE_PORT, API_IMAGE_PORT). The test also uses WEB_IMAGE_PORT + 3 to + 7.
# B25_OVERRIDE is an optional compose file.
# Each case stops or breaks one part and starts it again. The test fails when a case gives
# the wrong result, or when the failure line does not give the address and the missing part.
set -uo pipefail
env_file=${B25_ENV:-.env}
set -a
# shellcheck source=/dev/null
. "$env_file"
set +a
web=http://127.0.0.1:$WEB_IMAGE_PORT
api=http://127.0.0.1:$API_IMAGE_PORT
project=${B25_PROJECT:-b25t}
compose() { docker compose -p "$project" --env-file "$env_file" -f docker-compose.yml ${B25_OVERRIDE:+-f "$B25_OVERRIDE"} --profile images "$@"; }
web_image=$(compose config --images | grep -v -e postgres -e api | head -1)
status=0

# expect NAME WEB_URL [PATTERN]: without PATTERN, the smoke check passes. With PATTERN, it fails with exactly one failure
# line, and this full line matches PATTERN: the address and the missing part.
expect() {
  local output code lines
  output=$(sh infra/smoke-check.sh "$2" "$api" 2>&1) && code=0 || code=$?
  lines=$(grep "^Smoke check failed: " <<< "$output")
  if [ -z "${3:-}" ] && [ "$code" = 0 ] && [ -z "$lines" ]; then echo "ok   $1: pass"; return; fi
  if [ -n "${3:-}" ] && [ "$code" != 0 ] && [ "$(wc -l <<< "$lines")" = 1 ] && [[ "$lines" =~ ^Smoke\ check\ failed:\ $3$ ]]; then
    echo "ok   $1: exit $code, $lines"
    return
  fi
  echo "FAIL $1: exit $code, expected '${3:-pass}', got '$lines'"
  return 1
}
wait_web() { for _ in $(seq 1 30); do curl -sf -o /dev/null "$1/en" && return; sleep 1; done; }
wait_card() { for _ in $(seq 1 30); do grep -q 'class="browse-link"' <<< "$(curl -s "$web/en")" && return; sleep 1; done; }
# broken_web NAME COMMAND [API_URL]: a second web container on the next port, with a shell command before the server.
broken_web() {
  broken_port=$((broken_port + 1)) broken=http://127.0.0.1:$broken_port
  docker rm -f "$project-$1" >/dev/null 2>&1
  docker run -d --name "$project-$1" --network "${project}_default" -p "127.0.0.1:$broken_port:8080" \
    -e API_URL="${3:-http://api:8080}" --entrypoint sh "$web_image" -c "$2 exec node apps/web/server.js" >/dev/null
  wait_web "$broken"
}
# All the rows of all the tables, without the random key that pg_dump writes.
rows() { compose exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --data-only | grep -v -E '^.(un)?restrict '; }

dumps=ok
before=$(rows) || dumps=failed
expect "all images up" "$web" || status=1
after=$(rows) || dumps=failed
if [ $dumps = failed ]; then echo "FAIL pg_dump gave an error, thus the test cannot compare the rows"; status=1
elif [ "$(wc -l <<< "$before")" -gt 100 ] && [ "$after" = "$before" ]; then
  echo "ok   the smoke check changes no row of the database ($(wc -l <<< "$before") lines)"
else echo "FAIL the smoke check changed the database, or the database has no rows"; status=1; fi
# The browse page without data from the API: it has no Demo label and no campaign card.
no_campaign='(does not contain .*demo-label.*|has no campaign.*)'

compose stop api >/dev/null 2>&1
expect "API stopped" "$web" "GET $api/health .*200.*" || status=1
compose start api >/dev/null 2>&1; wait_card

compose stop postgres >/dev/null 2>&1
expect "database stopped" "$web" "the browse page $web/en $no_campaign" || status=1
compose start postgres >/dev/null 2>&1; wait_card

# These cases use web containers of their own, thus they run at the same time as the case "web stopped".
compose stop web >/dev/null 2>&1
broken_port=$((WEB_IMAGE_PORT + 3))
jobs=()
expect "web stopped" "$web" "GET $web/en .*200.*" & jobs+=($!)
broken_web no-api "" "http://api:9"
no_api=$broken
expect "web with API_URL on a closed port" "$broken" "the browse page $broken/en $no_campaign" & jobs+=($!)
for kind in css js; do
  if [ $kind = css ]; then type=text/css; else type=javascript; fi
  broken_web "no-$kind" "rm -f apps/web/.next/static/chunks/*.$kind;"
  expect "web without its $kind files" "$broken" "GET $broken/_next/static/chunks/[^ ]+\.$kind gave 404 .*$type.*" & jobs+=($!)
done
broken_web no-public "rm -rf apps/web/public/*;"
expect "web without its public images" "$broken" "GET $broken/[^ ]+\.(svg|png|jpe?g|webp|avif) gave 404 .*image/.*" & jobs+=($!)
for job in "${jobs[@]}"; do wait "$job" || status=1; done
compose start web >/dev/null 2>&1; wait_card

# B-136: each main page, broken in different ways. The web app without the API gives the real load errors.
python3 -I tests/deploy/smoke-pages.py "$web" "$api" "$no_api" $((WEB_IMAGE_PORT + 3)) || status=1
docker rm -f "$project-no-api" "$project-no-css" "$project-no-js" "$project-no-public" >/dev/null 2>&1

# Each deploy runs migrate-and-seed.sh again. A second run must pass and add no duplicates.
count() { compose exec -T postgres psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -tAc \
  "select (select count(*) from campaigns) || '/' || (select count(*) from donation_simulations)"; }
before=$(count)
if compose run --rm -T api ./migrate-and-seed.sh >/dev/null 2>&1 && [ "$(count)" = "$before" ]; then
  echo "ok   second migrate-and-seed: exit 0, campaigns/donations $before"
else echo "FAIL second migrate-and-seed: exit not 0 or the counts changed ($before -> $(count))"; status=1; fi

expect "all images up again" "$web" || status=1
exit $status
