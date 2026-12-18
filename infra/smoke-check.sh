#!/bin/sh
# Smoke check of a deployed PawKind: ./infra/smoke-check.sh WEB_URL API_URL (no slash at the end).
# It fails when GET /health of the API does not give {"status":"ok"}, or when the English browse page
# has no campaign, no Demo label or no simulation notice. A campaign on the browse page proves that
# the web app, the API and the database work together, because /health does not use the database.
set -eu
web=${1:?Give the web URL}
api=${2:?Give the API URL}

# A new Cloud Run instance can need some seconds to start, so curl tries again.
get() {
  curl --silent --show-error --fail --location --retry 5 --retry-all-errors --retry-delay 5 --max-time 30 "$1"
}

fail() {
  echo "Smoke check failed: $1" >&2
  exit 1
}

health=$(get "$api/health") || fail "GET $api/health did not answer with 200"
[ "$health" = '{"status":"ok"}' ] || fail "GET $api/health gave $health"
echo "OK: GET $api/health"

page=$(get "$web/en") || fail "GET $web/en did not answer with 200"
for text in 'href="/en/campaigns/' 'class="demo-label">Demo<' 'All payments are simulated'; do
  printf '%s' "$page" | grep -q -F "$text" || fail "the browse page $web/en does not contain $text"
done
echo "OK: the browse page $web/en shows campaigns, the Demo label and the simulation notice"
