#!/usr/bin/env bash
# Does the API count each user of the web app apart (SR-01)? docs/abuse-controls.md, "The check of the two addresses".
#   bash infra/rate-limit-check.sh WEB_URL API_URL
# The first address is the IPv4 address of this computer, and the second address is its IPv6 address.
# With --local before the URLs, the script sets X-Forwarded-For to give two addresses. This is for a local stack only.
# Exit code: 0 PASS, 1 FAIL, 2 NOT PROVEN. The output never shows an address, a URL or the text of an answer.
set -uo pipefail
max=65
window=3600 # The seconds of LIMITS["species_suggestion"] in services/api/app/rate_limit.py.

result() { # result EXIT_CODE LINE
  echo "$2"
  exit "$1"
}

first=(-4)
second=(-6)
if [ "${1:-}" = --local ]; then
  shift
  for url in "$@"; do
    [[ $url =~ ^http://(127\.0\.0\.1|localhost):[0-9]+/?$ ]] ||
      result 2 "NOT PROVEN: --local permits only http://127.0.0.1:PORT and http://localhost:PORT."
  done
  first=(-4 -H "X-Forwarded-For: 198.51.100.7")
  second=(-4 -H "X-Forwarded-For: 2001:db8::7")
fi
[ $# = 2 ] || result 2 "NOT PROVEN: give the web URL and the API URL."
web=${1%/}
api=${2%/}

# ask URL CURL_OPTION...: send a small file that is not an image. It sets answer and code.
# Only the two answers of the API itself keep a plain code, because Cloud Run can also give 429.
ask() {
  local url=$1
  shift
  answer=$(curl -q --silent --include --max-time 30 --write-out '\n%{http_code}' "$@" \
    -H "Origin: $web" -F "file=x;filename=x.txt" "$url")
  code=${answer##*$'\n'}
  case $code$answer in
    422*'"Not a valid image"'* | 429*'"Too many requests"'*) ;;
    000*) code="000 (no answer)" ;;
    *) code="$code (not an answer of the limit)" ;;
  esac
}

start=$SECONDS
count=0
code=422
while [ "$code" = 422 ] && [ "$count" -lt "$max" ]; do
  ask "$web/api/species/suggestion" "${first[@]}"
  count=$((count + 1))
done
echo "First address, web app: requests $count, the last answer is $code"
[ "$code" != 422 ] || result 2 "NOT PROVEN: the first address got no 429 after $max requests."
[ "$code" = 429 ] || result 2 "NOT PROVEN: the web app did not give 422 or 429 to the first address."

ask "$web/api/species/suggestion" "${second[@]}"
other=$code
echo "Second address, web app: requests 1, the answer is $other"

ask "$api/species/suggestion" "${first[@]}"
direct=$code
echo "First address, direct to the API: requests 1, the answer is $direct"
# The count of the direct client started in this run only when almost all of its window is left.
left=$(printf '%s' "$answer" | tr -d '\r' | sed -n 's/^[Rr]etry-[Aa]fter: *\([0-9][0-9]*\)$/\1/p')
oldest=$((window - (SECONDS - start) - 1))

[ "$other" != 429 ] || result 1 "FAIL: the API counts the two addresses together."
[ "$direct" != 422 ] || result 1 "FAIL: the API does not refuse the direct request, so it did not count the first address."
[ "$direct" = 429 ] || result 2 "NOT PROVEN: the API did not give 422 or 429 to the direct request."
[ "${left:-0}" -ge "$oldest" ] ||
  result 2 "NOT PROVEN: the first address had a count before this run. Wait 1 hour, and run the check again."
[ "$other" != "000 (no answer)" ] ||
  result 2 "NOT PROVEN: no second address. Steps 1 and 3 are correct. In less than 1 hour, do step 2 from a different computer (docs/abuse-controls.md)."
[ "$other" = 422 ] || result 2 "NOT PROVEN: the web app did not give 422 or 429 to the second address."
result 0 "PASS: the API counts the two addresses apart."
