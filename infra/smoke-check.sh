#!/bin/sh
# Smoke check of a deployed PawKind: ./infra/smoke-check.sh WEB_URL API_URL (no slash at the end).
# It fails when GET /health of the API does not give {"status":"ok"}, or when the English browse page
# has no campaign, no Demo label or no simulation notice. A campaign on the browse page proves that
# the web app, the API and the database work together, because /health does not use the database.
# Each CSS, JavaScript and image file that the browse page links must give 200, the correct content
# type and a body, because without them the page has no style, does not hydrate or shows no drawings.
set -eu
web=${1:?Give the web URL}
api=${2:?Give the API URL}

# A new Cloud Run instance can need some seconds to start, so curl tries again.
get() {
  curl --silent --show-error --fail --location --retry 5 --retry-all-errors --retry-delay 5 --max-time 30 "$1"
}

# check_file PATH: the file of the web app gives 200, a body and the content type of its extension.
check_file() {
  case $1 in
    *.css) want=text/css ;;
    *.js) want=javascript ;;
    *) want=image/ ;;
  esac
  result=$(curl --silent --show-error --output /dev/null --write-out '%{http_code} %{size_download} %{content_type}' \
    --retry 5 --retry-all-errors --retry-delay 5 --max-time 30 "$web$1") || result="no answer"
  code=${result%% *}
  rest=${result#* }
  size=${rest%% *}
  type=${rest#* }
  case $type in *"$want"*) right_type=yes ;; *) right_type=no ;; esac
  if [ "$code" != 200 ] || [ "$size" -eq 0 ] || [ "$right_type" = no ]; then
    fail "GET $web$1 gave $result (expected 200, a body and $want)"
  fi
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

files=$(printf '%s' "$page" | grep -o -E '(src|href)="/[^"?]*\.(css|js|svg|png|jpe?g|webp|avif)"' |
  sed -E 's/^(src|href)="//; s/"$//' | sort -u)
for kind in '\.css$' '\.js$' '\.(svg|png|jpe?g|webp|avif)$'; do
  printf '%s\n' "$files" | grep -q -E "$kind" || fail "the browse page $web/en links no file that matches $kind"
done
for file in $files; do
  check_file "$file"
done
echo "OK: the $(printf '%s\n' "$files" | wc -l | tr -d ' ') CSS, JavaScript and image files of the browse page"
