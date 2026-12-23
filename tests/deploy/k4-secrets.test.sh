#!/usr/bin/env bash
# B-89: step 3 of tests/deploy/k4-secrets.sh must accept the exact local URL of tests/ci/db-backup-restore.sh and
# reject the same password on another host, in the history and in the work tree. It uses a temporary git repo and a
# stub docker (no gitleaks). Run from the repo root:
#   bash tests/deploy/k4-secrets.test.sh
set -uo pipefail
status=0
check=$PWD/tests/deploy/k4-secrets.sh
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
unset KAGGLE_API_TOKEN OPENAI_API_KEY GEMINI_API_KEY
# The stub docker reads the tar stream to the end (else tar can fail on a closed pipe) and finds no secret.
mkdir "$work/bin"
printf '#!/bin/sh\ncase " $* " in *" -i "*) cat > /dev/null;; esac\nexit 0\n' > "$work/bin/docker"
chmod +x "$work/bin/docker"
cd "$work" || exit 1
git init -q repo && cd repo || exit 1
git config user.email t@example.com && git config user.name t
mkdir -p .github/workflows
echo 'GEMINI_API_KEY=gemini-api-key:latest' > .github/workflows/deploy.yml

# expect NAME WANT LINE...: WANT is the exit code, and each LINE starts a line of the output.
expect() {
  local name=$1 want=$2 got line
  shift 2
  PATH="$work/bin:$PATH" bash "$check" ${logs:+"$logs"} > "$work/out" 2>&1
  got=$?
  [ "$got" = "$want" ] || { echo "FAIL $name: exit $got"; cat "$work/out"; status=1; return; }
  for line in "$@"; do
    grep -qF -- "$line" "$work/out" || { echo "FAIL $name: no line '$line'"; cat "$work/out"; status=1; return; }
  done
  echo "ok   $name (exit $got)"
}
commit() { git add -A && git commit -q -m "$1"; }

# LOG_DIR of the check: empty for no logs.
logs=""
echo 'server="postgresql+psycopg://pawkind:dbcheck@127.0.0.1:$port"' > backup.sh && commit "the local backup URL"
expect "the exact local backup URL" 0 "ok   database URLs in the history" "ok   database URLs in the tree"
logs=$work/logs && mkdir "$logs"
# The URL is an argument of printf, thus the escapes are not after the URL in this file.
printf 'connect %s\tok\n' "postgresql+psycopg://pawkind:dbcheck@127.0.0.1:5432/source" > "$logs/tab.log"
printf 'connect %s\r\n' "postgresql+psycopg://pawkind:dbcheck@127.0.0.1:5432/restored" > "$logs/crlf.log"
expect "the local backup URL in logs with a tab and with CRLF" 0 "ok   database URLs in the logs"
logs=""
# The test source never has a full URL that the check must reject, because the check would reject this file.
printf 'url="postgresql+psycopg%s"\n' "://pawkind:dbcheck@db.example.com:5432/x" > remote.sh && commit "another host"
expect "the same password for another host" 1 "FAIL database URLs in the history: 1" "FAIL database URLs in the tree: 1"
git reset -q --hard HEAD~1
printf 'url="postgresql+psycopg%s"\n' "://pawkind:dbcheck@127.0.0.1:5432/source?host=db.example.com" > remote.sh
commit "a host option for another host"
expect "a host option for another host" 1 "FAIL database URLs in the history: 1" "FAIL database URLs in the tree: 1"
git reset -q --hard HEAD~1
printf 'url="postgresql+psycopg%s"\n' "://pawkind:xpostgresql://y@db.example.com:5432/x" > remote.sh
commit "a scheme in the password"
expect "a scheme in the password" 1 "FAIL database URLs in the history: 1" "FAIL database URLs in the tree: 1"
git reset -q --hard HEAD~1
# The tester edge cases. Each case is one commit on the local backup URL, then a reset to it.
ok_lines=("ok   database URLs in the history" "ok   database URLs in the tree")
bad_lines=("FAIL database URLs in the history: 1" "FAIL database URLs in the tree: 1")
# edge NAME WANT REST: the URL is "postgresql" + REST, thus the source never holds a full URL that the check rejects.
edge() {
  local name=$1 want=$2
  printf 'url="postgresql%s"\n' "$3" > edge.sh && commit "$name"
  if [ "$want" = 0 ]; then expect "$name" 0 "${ok_lines[@]}"; else expect "$name" 1 "${bad_lines[@]}"; fi
  git reset -q --hard HEAD~1
}
edge "the exact local backup URL with database source" 0 "+psycopg://pawkind:dbcheck@127.0.0.1:55432/source"
edge "the local backup URL with another port (DB_CHECK_PORT)" 0 "+psycopg://pawkind:dbcheck@127.0.0.1:6543/restored"
edge "an unknown password for another host" 1 "://app:Zq7uKx2Lm9@db.prod.example.com:5432/app"
edge "another password on 127.0.0.1" 1 "+psycopg://pawkind:Zq7uKx2Lm9@127.0.0.1:5432/source"
edge "another database name" 1 "+psycopg://pawkind:dbcheck@127.0.0.1:5432/other"
edge "a host that starts with 127.0.0.1" 1 "+psycopg://pawkind:dbcheck@127.0.0.1.evil.example:5432/source"
exit $status
