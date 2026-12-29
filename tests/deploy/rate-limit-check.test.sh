#!/usr/bin/env bash
# B-150: the result of infra/rate-limit-check.sh for each group of answers, with a fake curl. It needs no app.
# Run from the repo root:
#   bash tests/deploy/rate-limit-check.test.sh
# shellcheck disable=SC2016 # the fake expands its variables when it runs.
set -uo pipefail
status=0
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/bin"
# FAKE_WEB: the answers of the web app to the first address (the last one repeats). FAKE_SECOND and FAKE_DIRECT: one answer.
# FAKE_LEFT: the seconds in Retry-After of the direct answer.
cat > "$work/bin/curl" << 'FAKE'
#!/usr/bin/env bash
echo "$*" >> "$FAKE_LOG"
case "$*" in
  *" -6 "* | *2001:db8*) code=$FAKE_SECOND ;;
  *https://api.example* | *localhost:2*) code=$FAKE_DIRECT ;;
  *)
    n=$(grep -c /api/species/suggestion "$FAKE_LOG")
    # shellcheck disable=SC2086 # one word for each answer
    set -- $FAKE_WEB
    [ "$n" -le $# ] || n=$#
    code=${!n}
    ;;
esac
case $code in
  422) body='{"detail":"Not a valid image"}' ;;
  422list) body='{"detail":[{"msg":"Field required"}]}' ;;
  429) body='{"detail":"Too many requests"}' ;;
  429cloud) body='Rate exceeded.' ;;
  000) printf '\n000'; exit 7 ;;
  *) body='secret-of-the-answer 192.0.2.1' ;;
esac
printf 'HTTP/2 %s\r\nretry-after: %s\r\n\r\n%s\n%s' "${code:0:3}" "$FAKE_LEFT" "$body" "${code:0:3}"
FAKE
chmod +x "$work/bin/curl"
export PATH="$work/bin:$PATH" FAKE_LOG="$work/log"
web=https://web.example
api=https://api.example
sixty=$(printf '422 %.0s' $(seq 60))

# check NAME EXIT_CODE LINE REQUESTS ARGUMENT...: LINE is the start of the last line, and REQUESTS the number of all requests.
check() {
  local name=$1 want=$2 line=$3 requests=$4 out code problem="" sent
  shift 4
  : > "$FAKE_LOG"
  out=$(bash infra/rate-limit-check.sh "$@" 2>&1)
  code=$?
  sent=$(wc -l < "$FAKE_LOG")
  [ "$code" = "$want" ] || problem="exit code $code"
  [[ "$(tail -1 <<< "$out")" == "$line"* ]] || problem="last line '$(tail -1 <<< "$out")'"
  [ "$(grep -c -e '^PASS' -e '^FAIL' -e '^NOT PROVEN' <<< "$out")" = 1 ] || problem="not one result line"
  [ "$sent" -eq "$requests" ] || problem="$sent requests"
  ! grep -q -e secret -e example -e 192.0 -e 198.51 -e 2001: <<< "$out" || problem="an address or an answer in the output"
  if [ -z "$problem" ]; then echo "ok   $name"; else echo "FAIL $name: $problem"; status=1; fi
}
# answers WEB SECOND DIRECT [LEFT]
answers() { export FAKE_WEB=$1 FAKE_SECOND=$2 FAKE_DIRECT=$3 FAKE_LEFT=${4:-3600}; }

answers "$sixty 429" 422 429
check "two counts" 0 "PASS: " 63 $web $api
check "a slash at the end of the URLs" 0 "PASS: " 63 $web/ $api/
check "--local with local URLs" 0 "PASS: " 63 --local http://127.0.0.1:1000 http://localhost:2000
check "--local with a URL that is not local" 2 "NOT PROVEN: --local" 0 --local http://127.0.0.1:1000 $api
check "--local with a name that only starts as a local one" 2 "NOT PROVEN: --local" 0 --local http://127.0.0.1:1000 http://localhost:2@api.example
check "no API URL" 2 "NOT PROVEN: give the web URL" 0 $web
check "no argument" 2 "NOT PROVEN: give the web URL" 0

answers "$sixty 429" 429 422
check "one count for all web users" 1 "FAIL: the API counts the two" 63 $web $api
answers "$sixty 429" 422 422
check "only the direct request finds the fault" 1 "FAIL: the API does not refuse" 63 $web $api
answers "$sixty 429" 000 422
check "the fault, and no second address" 1 "FAIL: the API does not refuse" 63 $web $api

answers 422 422 429
check "no 429 after 65 requests" 2 "NOT PROVEN: the first address got no 429" 65 $web $api
answers "$sixty 429" 422 429 1800
check "an old count of the direct client" 2 "NOT PROVEN: the first address had a count" 63 $web $api
answers "$sixty 429" 000 429
check "no second address" 2 "NOT PROVEN: no second address" 63 $web $api
for code in 000 200 403 422list 429cloud 500 502; do
  answers "422 $code" 422 429
  check "the first address gets $code" 2 "NOT PROVEN: the web app did not" 2 $web $api
  answers "$sixty 429" 422 $code
  check "the direct request gets $code" 2 "NOT PROVEN: the API did not" 63 $web $api
  [ $code != 000 ] || continue
  answers "$sixty 429" $code 429
  check "the second address gets $code" 2 "NOT PROVEN: the web app did not" 63 $web $api
done
exit $status
