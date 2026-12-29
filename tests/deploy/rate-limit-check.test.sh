#!/usr/bin/env bash
# B-150: the result of infra/rate-limit-check.sh for each group of answers, with a fake curl. It needs no app.
# The cases run at the same time, because each full check has a pause of 5 seconds. Run from the repo root:
#   bash tests/deploy/rate-limit-check.test.sh
# shellcheck disable=SC2016 # the fake expands its variables when it runs.
set -uo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin" "$work/out"
# FAKE_WEB: the answers of the web app to the first address (the last one repeats). FAKE_SECOND and FAKE_DIRECT: one answer.
# FAKE_LEFT: the seconds in Retry-After of the direct answer; "old" is a count that started 10 seconds before the first
# request. FAKE_DELAY: the seconds that the direct answer is late.
cat > "$work/bin/curl" << 'FAKE'
#!/usr/bin/env bash
all=$*
[ -s "$FAKE_LOG" ] || date +%s > "$FAKE_LOG.start"
echo "$all" >> "$FAKE_LOG"
[ "$FAKE_LEFT" != old ] || FAKE_LEFT=$((3590 - $(date +%s) + $(cat "$FAKE_LOG.start")))
headers=/dev/null
while [ $# -gt 0 ]; do
  [ "$1" != --dump-header ] || headers=$2
  shift
done
case "$all" in
  *" -6 "* | *2001:db8*) code=$FAKE_SECOND ;;
  *https://api.example* | *localhost:2*)
    code=$FAKE_DIRECT
    sleep "$FAKE_DELAY"
    ;;
  *)
    mapfile -t sent < "$FAKE_LOG"
    n=${#sent[@]}
    # shellcheck disable=SC2086 # one word for each answer
    set -- $FAKE_WEB
    [ "$n" -le $# ] || n=$#
    code=${!n}
    ;;
esac
status=0
case $code in
  422) body='{"detail":"Not a valid image"}' ;;
  429) body='{"detail":"Too many requests"}' ;;
  422list) body='{"detail":[{"msg":"Field required"}]}' ;;
  422other) body='{"detail":"secret","text":"Not a valid image"}' ;;
  429cloud) body='Rate exceeded.' ;;
  429other) body='{"detail":"secret","text":"Too many requests"}' ;;
  429cut) body='{"detail":"Too many requests"}' status=18 ;;
  000) body="" status=7 ;;
  *) body='secret-of-the-answer 192.0.2.1' ;;
esac
printf 'HTTP/1.1 100 Continue\r\nretry-after: 3600\r\n\r\nHTTP/2 %s\r\n%s\r\n' "${code:0:3}" "${FAKE_LEFT:+retry-after: $FAKE_LEFT}" > "$headers"
echo 'curl: secret 192.0.2.1' >&2
printf '%s\n%s' "$body" "${code:0:3}"
exit $status
FAKE
# With FAKE_NOW, the time is fixed.
REAL_DATE=$(command -v date)
cat > "$work/bin/date" << 'FAKE'
#!/usr/bin/env bash
if [ "$*" = +%s ] && [ -n "${FAKE_NOW:-}" ]; then echo "$FAKE_NOW"; else exec "$REAL_DATE" "$@"; fi
FAKE
chmod +x "$work/bin/curl" "$work/bin/date"
export REAL_DATE
export PATH="$work/bin:$PATH"
web=https://web.example
api=https://api.example
sixty=$(printf '422 %.0s' $(seq 60))
number=0

one() { # one NAME EXIT_CODE LINE REQUESTS ARGUMENT...
  local name=$1 want=$2 line=$3 requests=$4 out code problem="" sent
  shift 4
  : > "$FAKE_LOG"
  out=$(bash infra/rate-limit-check.sh "$@" 2>&1)
  code=$?
  sent=$(wc -l < "$FAKE_LOG")
  [ "$code" = "$want" ] || problem="exit code $code"
  [[ "$(tail -n 1 <<< "$out")" == "$line"* ]] || problem="last line '$(tail -n 1 <<< "$out")'"
  [ "$(grep -c -e '^PASS' -e '^FAIL' -e '^NOT PROVEN' -e '^ONLY' <<< "$out")" = 1 ] || problem="not one result line"
  [ "$sent" -eq "$requests" ] || problem="$sent requests"
  ! grep -q -e secret -e example -e 192.0 -e 198.51 -e 2001: -e 99999 <<< "$out" || problem="an address or an answer in the output"
  [ "$(grep -c -e '^-q .*--globoff --noproxy \* ' "$FAKE_LOG")" -eq "$sent" ] || problem="curl without the safe options"
  if [ -z "$problem" ]; then echo "ok   $name"; else echo "FAIL $name: $problem"; fi
}
# check NAME EXIT_CODE LINE REQUESTS ARGUMENT...: LINE is the start of the last line, and REQUESTS the number of all requests.
check() {
  number=$((number + 1))
  FAKE_LOG="$work/log$number" one "$@" > "$work/out/$(printf %03d $number)" &
}
# answers WEB SECOND DIRECT [LEFT] [DELAY]
answers() { export FAKE_WEB=$1 FAKE_SECOND=$2 FAKE_DIRECT=$3 FAKE_LEFT=${4-3600} FAKE_DELAY=${5:-0}; }

answers "$sixty 429" 422 429
check "two counts" 0 "PASS: " 63 --exclusive $web $api
check "a slash at the end of the URLs" 0 "PASS: " 63 --exclusive $web/ $api/
check "--local with local URLs" 0 "PASS: " 63 --local --exclusive http://127.0.0.1:1000 http://localhost:2000
check "--local with a URL that is not local" 2 "NOT PROVEN: a URL" 0 --local --exclusive http://127.0.0.1:1000 $api
check "--local with a name that only starts as a local one" 2 "NOT PROVEN: a URL" 0 --local --exclusive http://127.0.0.1:1000 http://localhost:2@api.example
check "a URL with two alternatives" 2 "NOT PROVEN: a URL" 0 --exclusive "https://{web,web}.example" $api
check "an argument that is not a URL" 2 "NOT PROVEN: a URL" 0 --exclusive 192.0.2.1 $api
check "no --exclusive" 2 "NOT PROVEN: confirm with --exclusive" 0 $web $api
check "an unknown option" 2 "NOT PROVEN: an option" 0 --exclusive --other $web $api
check "no API URL" 2 "NOT PROVEN: give the web URL" 0 --exclusive $web
check "no argument" 2 "NOT PROVEN: give the web URL" 0

answers "$sixty 429" 429 422
check "one count for all web users" 1 "FAIL: the second address got 429" 63 --exclusive $web $api
answers "$sixty 429" 422 422
check "only the direct request finds the fault" 1 "FAIL: the API does not refuse" 63 --exclusive $web $api

answers 422 422 429
check "no 429 after 65 requests" 2 "NOT PROVEN: the first address got no 429" 65 --exclusive $web $api
answers "$sixty 429" 422 429 1800
check "an old count of the direct client" 2 "NOT PROVEN: the first address had a count" 63 --exclusive $web $api
answers "$sixty 429" 422 429 old 8
check "an old count and a late answer" 2 "NOT PROVEN: the first address had a count" 63 --exclusive $web $api
answers "${sixty#422 } 429" 422 422
check "an old count of the web app that ends before the direct request" 2 "NOT PROVEN: the first address got 429 after 59 requests" 60 --exclusive $web $api
answers "$sixty 422 422 422 422 429" 422 429
check "429 after 64 requests" 2 "NOT PROVEN: the first address got 429 after 64 requests" 65 --exclusive $web $api
for left in "" 0 0800 3601 5000 999999999999999999999999999999 secret "3598 secret" $'3600\r\nretry-after: 3600' $'\r\nretry-after: 3600'; do
  answers "$sixty 429" 422 429 "$left"
  check "Retry-After ${left@Q} in the last headers" 2 "NOT PROVEN: the API gave no correct Retry-After" 63 --exclusive $web $api
done
answers "$sixty 429" 429 429 $'3600\r\nretry-after: 3600'
check "the second address gets 429, and two Retry-After" 2 "NOT PROVEN: the API gave no correct Retry-After" 63 --exclusive $web $api
answers "$sixty 429" 429 429
check "the two addresses and the direct request get 429" 1 "FAIL: the second address got 429" 63 --exclusive $web $api
answers "$sixty 429" 422 429 $'3600 \t'
check "Retry-After with spaces at the end" 0 "PASS: " 63 --exclusive $web $api
answers "$sixty 429" 000 429
export FAKE_NOW=1767225000 # 2025-12-31 23:50 UTC
check "no second address" 2 "NOT PROVEN: no second address. Steps 1 and 3 are correct. Do step 2 from a different computer before 2026-01-01 00:48 UTC." 63 --exclusive $web $api
unset FAKE_NOW
answers "$sixty 429" 000 429 1800
check "no second address, and an old count" 2 "NOT PROVEN: the first address had a count" 63 --exclusive $web $api
answers "$sixty 429" 000 422
check "no second address, and the direct request is not refused" 2 "NOT PROVEN: no second address. Step 3 is not" 63 --exclusive $web $api
answers "$sixty 429" 429 502
check "the second address gets 429, and the direct request 502" 2 "NOT PROVEN: the API did not" 63 --exclusive $web $api
for code in 000 200 403 422list 422other 429cloud 429other 429cut 500 502; do
  answers "422 $code" 422 429
  check "the first address gets $code" 2 "NOT PROVEN: the web app did not" 2 --exclusive $web $api
  answers "$sixty 429" 422 $code
  check "the direct request gets $code" 2 "NOT PROVEN: the API did not" 63 --exclusive $web $api
  answers $code 422 429
  check "--second gets $code" 2 "NOT PROVEN: the web app did not" 1 --second $web
  [ $code != 000 ] || continue
  answers "$sixty 429" $code 429
  check "the second address gets $code" 2 "NOT PROVEN: the web app did not" 63 --exclusive $web $api
done
answers 422 422 429
check "--second gets 422" 3 "ONLY STEP 2 IS CORRECT" 1 --second $web
answers 429 422 429
check "--second gets 429" 1 "FAIL: the second address got 429" 1 --second $web
check "--second with two URLs" 2 "NOT PROVEN: give the web URL" 0 --second $web $api

wait
cat "$work"/out/*
[ "$(cat "$work"/out/* | grep -c '^ok ')" -eq "$number" ]
