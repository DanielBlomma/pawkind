#!/usr/bin/env bash
# B-149: step 1 of tests/deploy/k4-secrets.sh with the real gitleaks image (Docker and the image are necessary).
# A: a linked worktree, where gitleaks cannot read the git history: exit 1, fixed text, no secret and no private path.
# B: a stand-alone repo with the history of HEAD: the scan of the history completes and the check passes.
# C: B with a fake key in an old commit of a second branch (a later commit removes it): the check finds it in the history.
# D: a folder that is not a git repository: exit 1 with the fixed text.
# E: B with the value of KAGGLE_API_TOKEN in an old commit (a later commit removes it): the check finds it in the history.
# F: a shallow clone of E (B-178): exit 1 with the fixed text, and no pass line for the history.
# The folders are under the repo root, because the Docker daemon cannot see each folder of the host (for example /tmp).
# Run from the repo root:
#   bash tests/deploy/k4-secrets.history.test.sh
set -uo pipefail
status=0
root=$PWD
work=$(mktemp -d "$root/.k4-history.XXXXXX")
cleanup() { git -C "$root" worktree remove --force "$work/wt" 2> /dev/null; rm -rf "$work"; }
trap cleanup EXIT
# rand CHARS: 16 different characters of CHARS in a random sequence.
rand() { fold -w1 <<< "$1" | shuf | head -16 | tr -d '\n'; }
b32=ABCDEFGHIJKLMNOPQRSTUVWXYZ234567
# Fake values for the secrets of the environment. They are made at run time and are never in a file of the repo.
export KAGGLE_API_TOKEN OPENAI_API_KEY GEMINI_API_KEY
KAGGLE_API_TOKEN=$(rand "$b32") OPENAI_API_KEY=$(rand "$b32") GEMINI_API_KEY=$(rand "$b32")
history_ok="ok   gitleaks: no secret in the commits of all branches"
fatal="FAIL gitleaks cannot read the git history: git gave a fatal error"

# run NAME DIR WANT: run the check in DIR. The check must exit WANT.
run() {
  (cd "$2" && bash "$root/tests/deploy/k4-secrets.sh") > "$work/$1.out" 2>&1
  local got=$?
  echo "--- $1: exit $got"; cat "$work/$1.out"
  [ "$got" = "$3" ] || { echo "FAIL $1: exit $got, not $3"; status=1; }
}
# has NAME LINE: the output of NAME has the full line LINE. hasnt NAME TEXT: the output does not have TEXT.
has() { grep -qxF -- "$2" "$work/$1.out" || { echo "FAIL $1: no line '$2'"; status=1; }; }
hasnt() { ! grep -qF -- "$2" "$work/$1.out" || { echo "FAIL $1: the output has '$3'"; status=1; }; }

git -C "$root" worktree add -q --detach "$work/wt" HEAD
run A "$work/wt" 1
has A "$fatal"
hasnt A "$history_ok" "the pass line of the history"
hasnt A "$root" "the private path of the repo"
for name in KAGGLE_API_TOKEN OPENAI_API_KEY GEMINI_API_KEY; do hasnt A "${!name}" "the value of $name"; done

git init -q "$work/b" && git -C "$work/b" fetch -q --no-tags "$root" HEAD && git -C "$work/b" checkout -q -b first FETCH_HEAD
run B "$work/b" 0
has B "$history_ok"
hasnt B "not a git repository" "a git error"

git clone -q "$work/b" "$work/c" && cd "$work/c" || exit 1
git config user.email t@example.com && git config user.name t && git checkout -q -b second
key=AKIA$(rand "$b32")
echo "aws_access_key_id = $key" > fake-key.txt && git add fake-key.txt && git commit -q -m "a fake key"
git rm -q fake-key.txt && git commit -q -m "remove the fake key"
git checkout -q first && cd "$root" || exit 1
run C "$work/c" 1
has C "FAIL gitleaks found a secret in the history"
has C "ok   gitleaks: no secret in the work tree"
hasnt C "$key" "the fake key"

mkdir "$work/d" && git archive HEAD | tar -x -C "$work/d"
GIT_CEILING_DIRECTORIES=$work run D "$work/d" 1
has D "$fatal"
hasnt D "$history_ok" "the pass line of the history"

git clone -q "$work/b" "$work/e" && cd "$work/e" || exit 1
git config user.email t@example.com && git config user.name t
echo "$KAGGLE_API_TOKEN" > marker.txt && git add marker.txt && git commit -q -m "a marker"
git rm -q marker.txt && git commit -q -m "remove the marker" && cd "$root" || exit 1
run E "$work/e" 1
has E "FAIL KAGGLE_API_TOKEN: 2 hits in the history"
hasnt E "$KAGGLE_API_TOKEN" "the value of KAGGLE_API_TOKEN"

git clone -q --depth 1 "file://$work/e" "$work/f" || exit 1
run F "$work/f" 1
has F "FAIL the git clone is shallow: the check cannot check the full git history"
hasnt F "$history_ok" "the pass line of the history"
hasnt F "in the history" "a result for the history"
hasnt F "$KAGGLE_API_TOKEN" "the value of KAGGLE_API_TOKEN"
exit $status
