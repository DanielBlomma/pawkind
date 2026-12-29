#!/bin/sh
# Smoke check of a deployed PawKind: ./infra/smoke-check.sh WEB_URL API_URL (no slash at the end).
# It fails when GET /health of the API does not give {"status":"ok"}, or when the English browse page
# has no campaign, no Demo label or no simulation notice. A campaign on the browse page proves that
# the web app, the API and the database work together, because /health does not use the database.
# Each CSS, JavaScript and image file that the browse page links must give 200, the correct content
# type and a body, because without them the page has no style, does not hydrate or shows no drawings.
# Then each main page that a visitor opens must give 200 and a part that is there only when the page works.
# The script only reads pages. It sends no form and adds no data.
set -eu
web=${1:?Give the web URL}
api=${2:?Give the API URL}

# The body of the last answer. In a file, the body of a new try replaces the body of a failed transfer.
body=$(mktemp)
trap 'rm -f "$body"' EXIT
trap 'exit 1' HUP INT TERM

# A new Cloud Run instance can need some seconds to start, so curl tries again.
get() {
  : > "$body"
  curl --silent --show-error --fail --output "$body" --retry 5 --retry-all-errors --retry-delay 5 --max-time 30 "$@"
}

# get_200 URL: the final answer has the status 200. A redirect is permitted.
get_200() {
  status=$(get --location --write-out '%{http_code}' "$1") ||
    fail "GET $1 did not answer with 200 (the last status is $status)"
  [ "$status" = 200 ] || fail "GET $1 gave $status (expected 200)"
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

# check_page PATH PART...: the page itself gives 200 (no redirect), is HTML and contains each part.
# Each part has a quote or a ">" of the HTML. The scripts of the page also have the texts, but not in this form.
check_page() {
  url=$web$1
  shift
  answer=$(get --write-out '%{http_code} %{content_type}' "$url") ||
    fail "GET $url did not give a complete page with 200 (the last status is ${answer%% *})"
  code=${answer%% *}
  [ "$code" = 200 ] || fail "GET $url gave $code (expected 200)"
  type=$(printf '%s' "${answer#* }" | cut -d ';' -f 1 | tr '[:upper:]' '[:lower:]' |
    sed -E 's/^[[:blank:]]+//; s/[[:blank:]]+$//')
  [ "$type" = text/html ] || fail "GET $url gave the content type '$type' (expected text/html)"
  for part in "$@"; do
    grep -q -F "$part" "$body" || fail "the page $url does not contain $part"
  done
  echo "OK: the page $url"
}

fail() {
  echo "Smoke check failed: $1" >&2
  exit 1
}

get_200 "$api/health"
health=$(cat "$body")
[ "$health" = '{"status":"ok"}' ] || fail "GET $api/health gave $health"
echo "OK: GET $api/health"

get_200 "$web/en"
for text in 'href="/en/campaigns/' 'class="demo-label">Demo<' 'All payments are simulated'; do
  grep -q -F "$text" "$body" || fail "the browse page $web/en does not contain $text"
done
echo "OK: the browse page $web/en shows campaigns, the Demo label and the simulation notice"

files=$(grep -o -E '(src|href)="/[^"?]*\.(css|js|svg|png|jpe?g|webp|avif)"' "$body" |
  sed -E 's/^(src|href)="//; s/"$//' | sort -u)
for kind in '\.css$' '\.js$' '\.(svg|png|jpe?g|webp|avif)$'; do
  printf '%s\n' "$files" | grep -q -E "$kind" || fail "the browse page $web/en links no file that matches $kind"
done
for file in $files; do
  check_file "$file"
done
echo "OK: the $(printf '%s\n' "$files" | wc -l | tr -d ' ') CSS, JavaScript and image files of the browse page"

# A campaign card, not the link of Milo's story: that link is fixed and is there also when the API fails.
campaign=$(grep -o -E 'class="browse-link"[^>]* href="/en/campaigns/[^"]+"' "$body" | head -n 1 |
  sed -E 's/.* href="//; s/"$//')
[ -n "$campaign" ] || fail "the browse page $web/en has no campaign card with a link"

check_page /ms 'class="browse-link"' '>PawKind ialah demo. Semua bayaran ialah simulasi'
check_page "$campaign" "href=\"$campaign/donate\""
check_page "$campaign/donate" 'name="amount"' "href=\"$campaign\""
# The donations of the demo shelter come from the API.
check_page /en/shelters/demo 'class="shelter-donations"'
check_page /en/moderation/demo 'moderation-item"'
# The list can be empty: it has only the campaigns that still need money.
check_page /en/sponsors 'sponsor-list"'
