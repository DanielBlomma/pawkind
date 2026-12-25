#!/usr/bin/env bash
# B-89: step 3 of tests/deploy/k4-secrets.sh must accept the exact local URL of tests/ci/db-backup-restore.sh and
# reject the same password on another host, in the history and in the work tree. B-149: step 1 must fail when gitleaks
# cannot read the git history. B-155: steps 2 and 3 must fail when git log cannot read the history. It uses a temporary
# git repo and a stub docker (no gitleaks). Run from the repo root:
#   bash tests/deploy/k4-secrets.test.sh
set -uo pipefail
status=0
check=$PWD/tests/deploy/k4-secrets.sh
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
unset KAGGLE_API_TOKEN OPENAI_API_KEY GEMINI_API_KEY
# The stub docker reads the tar stream to the end (else tar can fail on a closed pipe) and finds no secret. For the scan
# of the git history, it writes $GIT_OUT to stderr and exits with $GIT_RC (default: no output and exit 0).
mkdir "$work/bin"
cat > "$work/bin/docker" << 'EOF'
#!/bin/sh
case " $* " in
  *" -i "*) cat > /dev/null;;
  *" git /repo "*) [ -z "${GIT_OUT:-}" ] || echo "$GIT_OUT" >&2; exit "${GIT_RC:-0}";;
esac
exit 0
EOF
chmod +x "$work/bin/docker"
cd "$work" || exit 1
git init -q repo && cd repo || exit 1
git config user.email t@example.com && git config user.name t
mkdir -p .github/workflows
echo 'GEMINI_API_KEY=gemini-api-key:latest' > .github/workflows/deploy.yml

# expect NAME WANT LINE...: WANT is the exit code, and each LINE is a full line of the output.
expect() {
  local name=$1 want=$2 got line
  shift 2
  PATH="$work/bin:$PATH" bash "$check" ${logs:+"$logs"} > "$work/out" 2>&1
  got=$?
  [ "$got" = "$want" ] || { echo "FAIL $name: exit $got"; cat "$work/out"; status=1; return; }
  for line in "$@"; do
    grep -qxF -- "$line" "$work/out" || { echo "FAIL $name: no line '$line'"; cat "$work/out"; status=1; return; }
  done
  echo "ok   $name (exit $got)"
}
commit() { git add -A && git commit -q -m "$1"; }
# The base commit has the workflow file and no URL. Each case starts from it.
commit "the workflow" && base=$(git rev-parse HEAD)
ok=": only the CI, local backup and placeholder passwords"
bad=": 1 with an unknown password"
# case_ NAME WANT REST: commit the URL "postgresql" + REST, run the check, then reset to the base commit.
# The test source never has a full URL that the check must reject, because the check would reject this file.
case_() {
  local name=$1 want=$2
  printf 'url="postgresql%s"\n' "$3" > url.sh && commit "$name"
  if [ "$want" = 0 ]; then
    expect "$name" 0 "ok   database URLs in the history$ok" "ok   database URLs in the tree$ok"
  else expect "$name" 1 "FAIL database URLs in the history$bad" "FAIL database URLs in the tree$bad"; fi
  git reset -q --hard "$base"
}

# LOG_DIR of the check: empty for no logs.
logs=$work/logs && mkdir "$logs"
# The URL is an argument of printf, thus the escapes are not after the URL in this file.
printf 'connect %s\tok\n' "postgresql+psycopg://pawkind:dbcheck@127.0.0.1:5432/source" > "$logs/tab.log"
printf 'connect %s\r\n' "postgresql+psycopg://pawkind:dbcheck@127.0.0.1:5432/restored" > "$logs/crlf.log"
expect "the local backup URL in logs with a tab and with CRLF" 0 "ok   database URLs in the logs$ok"
logs=""
# B-149: step 1 of the check. A pass needs exit 0 and no output of gitleaks.
step1="gitleaks: no secret in the commits of all branches"
expect "a clean git history" 0 "ok   $step1"
# git_case NAME OUT RC LINE: the stub gives OUT and RC for the scan of the history. The check must exit 1 with LINE, with
# no ok line of step 1 and no private text of OUT.
git_case() {
  GIT_OUT=$2 GIT_RC=$3 expect "$1" 1 "$4"
  if grep -qF -e "ok   $step1" -e "/private/path" "$work/out"; then echo "FAIL $1: a pass line or private text"; status=1; fi
}
git_case "gitleaks cannot read the git history (exit 0)" "ERR [git] fatal: not a git repository: /private/path" 0 \
  "FAIL gitleaks cannot read the git history: git gave a fatal error"
git_case "gitleaks cannot read the git history (exit 1)" "ERR [git] fatal: bad object: /private/path" 1 \
  "FAIL gitleaks cannot read the git history: git gave a fatal error"
git_case "gitleaks finds a secret" "WRN leaks found: 1" 1 "FAIL gitleaks found a secret in the history"
git_case "docker cannot start gitleaks" "docker: error /private/path" 125 \
  "FAIL gitleaks did not complete the scan of the history (exit 125)"
git_case "an unknown output with exit 0" "ERR /private/path" 0 "FAIL gitleaks did not complete the scan of the history (exit 0)"
# B-155: steps 2 and 3 of the check must fail with fixed text when git log cannot read the history (a broken ref).
token=review-marker
hist_ok=("ok   KAGGLE_API_TOKEN: 0 hits in the history" "ok   database URLs in the history$ok")
KAGGLE_API_TOKEN=$token expect "a normal history with a token in the environment" 0 "${hist_ok[@]}"
mkdir -p .git/refs/heads/private && echo "missing object" > .git/refs/heads/private/path
KAGGLE_API_TOKEN=$token expect "git log cannot read the history (a broken ref)" 1 \
  "FAIL secrets in the history: git log cannot read the git history" \
  "FAIL database URLs in the history: git log cannot read the git history"
if grep -qF -e "${hist_ok[0]}" -e "${hist_ok[1]}" -e "private/path" -e "$token" "$work/out"; then
  echo "FAIL a broken ref: a pass line of the history, git text or the token"; status=1
fi
# B-155 T2: hist_case NAME: run the check with stdout and stderr apart, and TMPDIR=$tmp (default: an empty folder).
# The check must exit 1, print exactly the two fixed history lines and no other history line, print nothing on stderr,
# print no token and no git text, and leave no file in the folder.
fixed=$(printf '%s\n' "FAIL secrets in the history: git log cannot read the git history" \
  "FAIL database URLs in the history: git log cannot read the git history")
hist_case() {
  local name=$1 got
  rm -rf "$work/tmp" && mkdir "$work/tmp"
  PATH="$work/bin:$PATH" TMPDIR=${tmp:-$work/tmp} bash "$check" > "$work/out" 2> "$work/err"
  got=$?
  if [ "$got" = 1 ] && [ "$(grep -a history "$work/out")" = "$fixed" ] && [ ! -s "$work/err" ] && [ -z "$(ls -A "$work/tmp")" ] \
    && ! grep -qaiF -e "$token" -e fatal -e "bad object" -e private/path -e "${oid:-private/path}" "$work/out"; then
    echo "ok   $name (exit $got)"
  else echo "FAIL $name: exit $got"; cat "$work/out" "$work/err"; status=1; fi
}
KAGGLE_API_TOKEN=$token hist_case "a broken ref: only the fixed history lines, no stderr, no file"
hist_case "a broken ref with no secret in the environment"
rm -r .git/refs/heads/private
oid=$(git rev-parse HEAD:.github/workflows/deploy.yml)
rm "$(git rev-parse --git-path "objects/${oid:0:2}/${oid:2}")"
KAGGLE_API_TOKEN=$token hist_case "a missing object (git log exit 128)"
git hash-object -w .github/workflows/deploy.yml > /dev/null
tmp=/nonexistent KAGGLE_API_TOKEN=$token hist_case "mktemp cannot make the history file"
rm -rf "$work/tmp" && mkdir "$work/tmp"
KAGGLE_API_TOKEN=$token TMPDIR=$work/tmp expect "a normal history leaves no history file" 0 "${hist_ok[@]}"
[ -z "$(ls -A "$work/tmp")" ] || { echo "FAIL a normal history: a file is left in TMPDIR"; status=1; }
case_ "the exact local backup URL" 0 '+psycopg://pawkind:dbcheck@127.0.0.1:$port'
case_ "the exact local backup URL with database source" 0 "+psycopg://pawkind:dbcheck@127.0.0.1:55432/source"
case_ "the local backup URL with another port (DB_CHECK_PORT)" 0 "+psycopg://pawkind:dbcheck@127.0.0.1:6543/restored"
case_ "the same password for another host" 1 "+psycopg://pawkind:dbcheck@db.example.com:5432/x"
case_ "a host option for another host" 1 "+psycopg://pawkind:dbcheck@127.0.0.1:5432/source?host=db.example.com"
case_ "a scheme in the password" 1 "+psycopg://pawkind:xpostgresql://y@db.example.com:5432/x"
case_ "an unknown password for another host" 1 "://app:Zq7uKx2Lm9@db.prod.example.com:5432/app"
case_ "another password on 127.0.0.1" 1 "+psycopg://pawkind:Zq7uKx2Lm9@127.0.0.1:5432/source"
case_ "another database name" 1 "+psycopg://pawkind:dbcheck@127.0.0.1:5432/other"
case_ "a host that starts with 127.0.0.1" 1 "+psycopg://pawkind:dbcheck@127.0.0.1.evil.example:5432/source"
exit $status
