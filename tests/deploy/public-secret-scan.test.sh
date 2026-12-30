#!/usr/bin/env bash
# B-137: tests/deploy/public-secret-scan.sh with temporary git repos and the real gitleaks image (Docker is necessary).
# Each case starts from the clean repo of the first case, which passes. Thus only the change of the case can be the cause.
# The false key is made at run time and is never in a file of the repo. Run from the repo root:
#   bash tests/deploy/public-secret-scan.test.sh
set -uo pipefail
root=$PWD
# Below the repo root, because the Docker daemon cannot see each folder of the host (for example /tmp).
work=$(mktemp -d "$root/.public-scan-test.XXXXXX") || exit 1
trap 'rm -rf "$work"' EXIT
export GIT_CONFIG_GLOBAL=$work/gitconfig
git config --file "$GIT_CONFIG_GLOBAL" user.email t@example.com
git config --file "$GIT_CONFIG_GLOBAL" user.name t
git config --file "$GIT_CONFIG_GLOBAL" init.defaultBranch main
key=AKIA$(fold -w1 <<< ABCDEFGHIJKLMNOPQRSTUVWXYZ234567 | shuf | head -16 | tr -d '\n')
name=file-with-the-key.txt
in_history="FAIL gitleaks found a secret in the history"
in_messages="FAIL gitleaks found a secret in the commit and tag messages, or the scan did not complete"

save() { git add -A && git commit -q -m "$1"; }
add_key() { echo "aws_access_key_id = $key" > "$name"; }

# The clean repo: 2 branches, 1 tag, 1 pull request and 3 commits.
git init -q "$work/clean" && cd "$work/clean" || exit 1
mkdir -p tests/deploy .github/workflows
cp "$root/tests/deploy/gitleaks.toml" tests/deploy/
echo 'GEMINI_API_KEY=gemini-api-key:latest' > .github/workflows/deploy.yml
save "first" && git tag -a v1 -m "the first tag"
git checkout -q -b second && echo two > two.txt && save "second"
git checkout -q --detach main && echo three > three.txt && save "third" && git update-ref refs/pull/7/head HEAD
git checkout -q main || exit 1

# Each change_NAME runs in a copy of the clean repo.
change_clean() { :; }
change_branch() { git checkout -q second && add_key && save "a key" && git checkout -q main; }
change_tag() { git checkout -q --detach && add_key && save "a key" && git tag v2 && git checkout -q main; }
change_pull() { git checkout -q refs/pull/7/head && add_key && save "a key" && git update-ref refs/pull/7/head HEAD && git checkout -q main; }
change_removed() { add_key && save "a key" && git rm -q "$name" && save "remove the key"; }
change_merge() {
  git merge -q --no-ff --no-commit second && add_key && save "a merge that adds a key" && git rm -q "$name" && save "remove the key"
}
change_message() { git commit -q --allow-empty -m "aws_access_key_id = $key"; }
change_tag_message() { git tag -a v2 -m "aws_access_key_id = $key"; }
change_shallow() { git rev-parse second > .git/shallow; }
change_missing() { rm -rf .git; }
# The branches are complete, but the pull request has no tree object. Thus the clone works and the fetch fails.
change_fetch() { local t; t=$(git rev-parse 'refs/pull/7/head^{tree}') && rm -f ".git/objects/${t:0:2}/${t:2}"; }
# A stub docker: gitleaks reports an error of git with exit 0, as it does for a damaged repo.
change_scanner() {
  mkdir ../bin && printf '#!/bin/sh\necho "ERR [git] error: /private/%s" >&2\n' "$name" > ../bin/docker && chmod +x ../bin/docker
}

# case_ NAME WANT LINE...: change a copy of the clean repo and scan it. The scan must exit WANT and print each LINE. It
# must not print the key or the file name, and it must remove its folder.
case_() {
  local id=$1 want=$2 dir=$work/case-$1 got line bad=""
  shift 2
  mkdir -p "$dir/run" && cp -R "$work/clean" "$dir/source" && ln -s "$root/tests" "$dir/run/tests"
  (cd "$dir/source" && "change_$id") > "$dir/change.out" 2>&1 || bad="the change did not work"
  (cd "$dir/run" && PATH="$dir/bin:$PATH" bash tests/deploy/public-secret-scan.sh "file://$dir/source") > "$dir/out" 2>&1
  got=$?
  [ "$got" = "$want" ] || bad="exit $got, not $want"
  for line in "$@"; do grep -qxF -- "$line" "$dir/out" || bad="no line '$line'"; done
  [ "$want" = 0 ] || ! grep -q '^PASS' "$dir/out" || bad="a PASS line"
  ! grep -qF -e "$key" -e "$name" "$dir/out" || bad="the output shows the key or the file name"
  [ "$(ls -A "$dir/run")" = tests ] || bad="the folder of the clone is not removed"
  if [ -z "$bad" ]; then echo "ok   $id (exit $got)"
  else echo "FAIL $id: $bad"; sed "s/$key/KEY/g" "$dir/out"; fi
}

cd "$root" || exit 1
{
  case_ clean 0 "PASS: no secret in the public repo" "commit of main: $(git -C "$work/clean" rev-parse main)" \
    "branches: 2" "tags: 1" "pull requests: 1" "commits: 3" &
  case_ branch 1 "$in_history" "commits: 4" &
  case_ tag 1 "$in_history" "tags: 2" "commits: 4" &
  case_ pull 1 "$in_history" "pull requests: 1" "commits: 4" &
  case_ removed 1 "$in_history" "ok   gitleaks: no secret in the work tree" &
  case_ merge 1 "$in_history" "ok   gitleaks: no secret in the work tree" &
  wait
  case_ message 1 "$in_messages" "ok   gitleaks: no secret in the commits of all branches" &
  case_ tag_message 1 "$in_messages" "ok   gitleaks: no secret in the commits of all branches" &
  case_ shallow 1 "FAIL the clone is shallow: it does not have all commits" &
  case_ missing 1 "FAIL git cannot clone the repo" &
  case_ fetch 1 "FAIL git cannot fetch all branches, tags and pull requests" &
  case_ scanner 1 "FAIL gitleaks did not complete the scan of the history (exit 0)" &
  wait
} | tee "$work/result"
[ "$(grep -c '^ok ' "$work/result")" = 12 ] && ! grep -q '^FAIL' "$work/result"
