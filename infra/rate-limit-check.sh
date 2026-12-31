#!/usr/bin/env bash
# Does the API count each user of the web app apart (SR-01)? docs/abuse-controls.md, "The check of the two addresses".
#   bash infra/rate-limit-check.sh --exclusive WEB_URL API_URL
#   bash rate-limit-check.sh --second WEB_URL    only step 2, from a different computer
# The first address is the IPv4 address of this computer, and the second address is its IPv6 address. With --second, it
# is the IPv4 address of the different computer. With --local, the script sets X-Forwarded-For to give two addresses, on
# a local stack only.
# --exclusive: you confirm that no other person or program uses the photo suggestion from the first address during the
# check. Without it, the result is NOT PROVEN, because such requests change the count.
# Exit code: 0 PASS, 1 FAIL, 2 NOT PROVEN, 3 only step 2 is correct. The output never shows an address, a URL or the
# text of an answer.
set -uo pipefail
max=65
limit=60    # The count and
window=3600 # the seconds of LIMITS["species_suggestion"] in services/api/app/rate_limit.py.

result() { # result EXIT_CODE LINE
  echo "$2"
  exit "$1"
}
clock() { # clock SECONDS_SINCE_1970: with the date of GNU, else with the date of macOS.
  date -u -d "@$1" '+%Y-%m-%d %H:%M UTC' 2> /dev/null || date -u -r "$1" '+%Y-%m-%d %H:%M UTC'
}

shared="FAIL: the second address got 429. The cause is one count for the two addresses, or an old count of the second address."
first=(-4)
second=(-6)
host='^https?://[A-Za-z0-9.-]+(:[0-9]+)?/?$'
urls=2
exclusive=no
while [[ ${1:-} == --* ]]; do
  case $1 in
    --exclusive) exclusive=yes ;;
    --second) urls=1 ;;
    --local)
      host='^http://(127\.0\.0\.1|localhost):[0-9]+/?$'
      first=(-4 -H "X-Forwarded-For: 198.51.100.7")
      second=(-4 -H "X-Forwarded-For: 2001:db8::7")
      ;;
    *) result 2 "NOT PROVEN: an option is not correct." ;;
  esac
  shift
done
[ $urls = 2 ] || [ "${second[0]}" = -4 ] || second=(-4)
[ $# = $urls ] || result 2 "NOT PROVEN: give the web URL and the API URL, or --second and the web URL."
for url in "$@"; do
  [[ $url =~ $host ]] || result 2 "NOT PROVEN: a URL is not correct. --local permits only 127.0.0.1 and localhost with a port."
done
[ $urls = 1 ] || [ $exclusive = yes ] ||
  result 2 "NOT PROVEN: confirm with --exclusive that nobody else uses the photo suggestion from the first address."
web=${1%/}
api=${2:-}
api=${api%/}
headers=$(mktemp) || result 2 "NOT PROVEN: the script cannot make a temporary file."
trap 'rm -f "$headers"' EXIT

# ask URL CURL_OPTION...: send a small file that is not an image. It sets code and the file of the headers.
# Only the two exact answers of the API give the code 422 or 429, because Cloud Run can also give 429.
ask() {
  local url=$1 answer
  shift
  answer=$(curl -q --silent --globoff --noproxy '*' --max-time 30 --dump-header "$headers" --write-out '\n%{http_code}' \
    "$@" -H "Origin: $web" -F "file=x;filename=x.txt" --url "$url" 2> /dev/null) || answer="$answer (incomplete)"
  code=${answer##*$'\n'}
  case $answer in
    $'{"detail":"Not a valid image"}\n422' | $'{"detail":"Too many requests"}\n429') ;;
    *$'\n000 (incomplete)') code="000 (no answer)" ;;
    *) code="${code%% *} (not an answer of the limit)" ;;
  esac
}

if [ $urls = 1 ]; then
  ask "$web/api/species/suggestion" "${second[@]}"
  echo "Second address, web app: requests 1, the answer is $code, at $(clock "$(date +%s)")"
  [ "$code" != 429 ] || result 1 "$shared"
  [ "$code" = 422 ] || result 2 "NOT PROVEN: the web app did not give 422 or 429 to the second address."
  result 3 "ONLY STEP 2 IS CORRECT: the full check also needs steps 1 and 3, and an answer before their time limit."
fi

start=$SECONDS
sleep 5 # Thus the count of this run starts clearly after the start, also with times in full seconds.
count=0
code=422
while [ "$code" = 422 ] && [ "$count" -lt "$max" ]; do
  ask "$web/api/species/suggestion" "${first[@]}"
  count=$((count + 1))
done
echo "First address, web app: requests $count, the last answer is $code"
[ "$code" != 422 ] || result 2 "NOT PROVEN: the first address got no 429 after $max requests."
[ "$code" = 429 ] || result 2 "NOT PROVEN: the web app did not give 422 or 429 to the first address."
[ "$count" = $((limit + 1)) ] ||
  result 2 "NOT PROVEN: the first address got 429 after $((count - 1)) requests, not after $limit. Wait 1 hour, and run the check again."

ask "$web/api/species/suggestion" "${second[@]}"
other=$code
echo "Second address, web app: requests 1, the answer is $other"

before=$SECONDS
now=$(date +%s)
ask "$api/species/suggestion" "${first[@]}"
direct=$code
echo "First address, direct to the API: requests 1, the answer is $direct"
# The full Retry-After of the last answer. Two of them, also when one is empty, give a value that is not correct.
left=$(tr -d '\r' < "$headers" | awk '
  /^HTTP\// { left = ""; n = 0 }
  tolower($0) ~ /^retry-after:/ {
    gsub(/^[^:]*:[ \t]*|[ \t]+$/, "")
    left = n++ ? left "," $0 : $0
  }
  END { print left }')
# The API rounds Retry-After up, and the times here are full seconds. Thus the count of the direct client started in
# this run only when Retry-After is at least this value.
needed=$((window + 2 - (before - start)))

case $other in 422 | 429 | 000*) ;; *) result 2 "NOT PROVEN: the web app did not give 422 or 429 to the second address." ;; esac
case $direct in 422 | 429) ;; *) result 2 "NOT PROVEN: the API did not give 422 or 429 to the direct request." ;; esac
[ "$direct" = 422 ] || { [[ $left =~ ^[1-9][0-9]{0,3}$ ]] && [ "$left" -le "$window" ]; } ||
  result 2 "NOT PROVEN: the API gave no correct Retry-After to the direct request."
case $other$direct in
  000*422) result 2 "NOT PROVEN: no second address. Step 3 is not correct: the API does not refuse the direct request." ;;
  429*) result 1 "$shared" ;;
  *422) result 1 "FAIL: the API does not refuse the direct request, so it did not count the first address." ;;
esac
[ "$left" -ge "$needed" ] ||
  result 2 "NOT PROVEN: the first address had a count before this run. Wait 1 hour, and run the check again."
# One minute less than the end of the count, because the clocks of two computers can be different.
[ "$other" = 422 ] ||
  result 2 "NOT PROVEN: no second address. Steps 1 and 3 are correct. Do step 2 from a different computer before $(clock $((now + left - 61)))."
result 0 "PASS: the API counts the two addresses apart."
