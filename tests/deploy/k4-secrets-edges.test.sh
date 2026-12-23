#!/usr/bin/env bash
# B-89 tester proof: step 3 of tests/deploy/k4-secrets.sh accepts the local backup URL of tests/ci/db-backup-restore.sh
# (also with another port, set by DB_CHECK_PORT) and rejects an unknown password, another host, another password and
# another database name. It uses a temporary git repo and a stub docker (no gitleaks). Run from the repo root:
#   bash tests/deploy/k4-secrets-edges.test.sh
set -uo pipefail
status=0
check=$PWD/tests/deploy/k4-secrets.sh
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
unset KAGGLE_API_TOKEN OPENAI_API_KEY GEMINI_API_KEY
mkdir "$work/bin"
printf '#!/bin/sh\ncase " $* " in *" -i "*) cat > /dev/null;; esac\nexit 0\n' > "$work/bin/docker"
chmod +x "$work/bin/docker"
cd "$work" && git init -q repo && cd repo || exit 1
git config user.email t@example.com && git config user.name t
mkdir -p .github/workflows
echo 'GEMINI_API_KEY=gemini-api-key:latest' > .github/workflows/deploy.yml

# case NAME WANT REST: commit one URL (scheme + REST), run the check, and compare the exit code and the step 3 lines.
# The URL is an argument of printf, thus this file never holds a full URL that the check must reject.
case_() {
  local name=$1 want=$2 got line
  printf 'url="postgresql%s"\n' "$3" > url.sh && git add -A && git commit -q -m "$name"
  PATH="$work/bin:$PATH" bash "$check" > "$work/out" 2>&1
  got=$?
  line="ok   database URLs in the history"
  [ "$want" = 0 ] || line="FAIL database URLs in the history: 1 "
  if [ "$got" = "$want" ] && grep -qF -- "$line" "$work/out" && grep -qF -- "${line/history/tree}" "$work/out"; then
    echo "ok   $name (exit $got)"
  else echo "FAIL $name: exit $got"; cat "$work/out"; status=1; fi
  git reset -q --hard HEAD~1
}
git add -A && git commit -q -m start
case_ "the exact local backup URL" 0 "+psycopg://pawkind:dbcheck@127.0.0.1:55432/source"
case_ "the local backup URL with another port" 0 "+psycopg://pawkind:dbcheck@127.0.0.1:6543/restored"
case_ "an unknown password for another host" 1 "://app:Zq7uKx2Lm9@db.prod.example.com:5432/app"
case_ "another password on 127.0.0.1" 1 "+psycopg://pawkind:Zq7uKx2Lm9@127.0.0.1:5432/source"
case_ "another database name" 1 "+psycopg://pawkind:dbcheck@127.0.0.1:5432/other"
case_ "a host that starts with 127.0.0.1" 1 "+psycopg://pawkind:dbcheck@127.0.0.1.evil.example:5432/source"
exit $status
