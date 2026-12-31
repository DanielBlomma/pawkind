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
# A value that gitleaks does not know: only the exact check of k4-secrets.sh can find it.
value=$(fold -w1 <<< abcdefghijklmnopqrstuvwxyz | shuf | tr -d '\n')
in_history="FAIL gitleaks found a secret in the history"
in_messages="FAIL gitleaks found a secret in the commit and tag messages, or the scan did not complete"
in_exact="FAIL KAGGLE_API_TOKEN: 1 hits in the history"
no_history="ok   gitleaks: no secret in the commits of all branches"
no_messages="ok   gitleaks: no secret in the commit and tag messages"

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
# A tag can hold a file or a folder that is in no commit.
key_blob() { echo "aws_access_key_id = $key" | git hash-object -w --stdin; }
change_tag_file() { git tag v2 "$(key_blob)"; }
change_tag_folder() { git tag -a v2 -m "a folder" "$(printf '100644 blob %s\t%s\n' "$(key_blob)" "$name" | git mktree)"; }
change_exact_message() { git commit -q --allow-empty -m "$value"; }
change_exact_tag_message() { git tag -a v2 -m "$value"; }
# The mark is in two parts, because this file must not have it.
change_allow_mark() {
  git checkout -q refs/pull/7/head && echo "aws_access_key_id = $key # gitleaks"":allow" > "$name" && save "a key" &&
    git update-ref refs/pull/7/head HEAD && git checkout -q main
}
# The ignore file has the exact finding of the old commit.
change_ignore_file() {
  change_removed && echo "$(git rev-parse HEAD~1):$name:aws-access-token:1" > .gitleaksignore && save "ignore the key"
}
# An attribute of main tells git to show no changes of the text files.
change_attribute() { change_branch && echo '*.txt -diff' > .gitattributes && save "an attribute"; }
# Only a file outside the repo has the value. The repo has a link to it.
change_link() { echo "$value" > ../outside.txt && ln -s "$PWD/../outside.txt" link && save "a link"; }
# The default branch has no rules, and main has them.
change_default() { git checkout -q -b other && git rm -q tests/deploy/gitleaks.toml && save "no rules"; }
# The git config of the caller sends the URL of the scan to the clean repo, but the source has a key.
change_config() {
  change_branch && echo "export GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=url.file://$work/clean.insteadOf \
    GIT_CONFIG_VALUE_0=file://$PWD" > ../env
}
change_shallow() { git rev-parse second > .git/shallow; }
change_missing() { rm -rf .git; }
# The branches are complete, but the pull request has no tree object. Thus the clone works and the fetch fails.
change_fetch() { local t; t=$(git rev-parse 'refs/pull/7/head^{tree}') && rm -f ".git/objects/${t:0:2}/${t:2}"; }
# A stub docker: gitleaks reports an error of git with exit 0, as it does for a damaged repo.
change_scanner() {
  mkdir ../bin && printf '#!/bin/sh\necho "ERR [git] error: /private/%s" >&2\n' "$name" > ../bin/docker && chmod +x ../bin/docker
}
# A stub docker: the container of the scanner does not start, and the error has a private text.
change_not_started() {
  mkdir ../bin && printf '#!/bin/sh\necho "docker: error /private/%s" >&2; exit 125\n' "$name" > ../bin/docker && chmod +x ../bin/docker
}
# A stub wc: the count fails with a text that can be private.
change_count() { mkdir ../bin && printf '#!/bin/sh\necho "%s" >&2; exit 128\n' "$name" > ../bin/wc && chmod +x ../bin/wc; }
# A stub docker: the scan of the files reports an error with exit 0, in a text that starts as a status line.
change_files_scanner() {
  mkdir ../bin && printf '#!/bin/sh\ncase "$*" in *"tar -xf"*) echo "ok   /private/%s";; esac\n' "$name" > ../bin/docker &&
    chmod +x ../bin/docker
}

# case_ NAME WANT LINE...: change a copy of the clean repo and scan it. The scan must exit WANT and print each LINE. It
# must not print the key or the file name, and it must remove its folder.
case_() {
  local id=$1 want=$2 dir=$work/case-$1 got line bad=""
  shift 2
  mkdir -p "$dir/run" && cp -R "$work/clean" "$dir/source" && ln -s "$root/tests" "$dir/run/tests"
  (cd "$dir/source" && "change_$id") > "$dir/change.out" 2>&1 || bad="the change did not work"
  (cd "$dir/run" && { [ ! -f "$dir/env" ] || . "$dir/env"; } && KAGGLE_API_TOKEN=$value PATH="$dir/bin:$PATH" bash tests/deploy/public-secret-scan.sh "file://$dir/source") > "$dir/out" 2>&1
  got=$?
  [ "$got" = "$want" ] || bad="exit $got, not $want"
  for line in "$@"; do grep -qxF -- "$line" "$dir/out" || bad="no line '$line'"; done
  [ "$want" = 0 ] || ! grep -q '^PASS' "$dir/out" || bad="a PASS line"
  ! grep -qF -e "$key" -e "$name" -e "$value" "$dir/out" || bad="the output shows the key, the value or the file name"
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
  case_ message 1 "$in_messages" "$no_history" &
  case_ tag_message 1 "$in_messages" "$no_history" &
  case_ shallow 1 "FAIL the clone is shallow: it does not have all commits" &
  case_ missing 1 "FAIL git cannot clone the repo" &
  case_ fetch 1 "FAIL git cannot fetch all branches, tags and pull requests" &
  case_ scanner 1 "FAIL gitleaks did not complete the scan of the history (exit 0)" &
  wait
  case_ tag_file 1 "$in_messages" "$no_history" "tags: 2" &
  case_ tag_folder 1 "$in_messages" "$no_history" "tags: 2" &
  case_ exact_message 1 "$in_exact" "$no_messages" &
  case_ exact_tag_message 1 "$in_exact" "$no_messages" &
  case_ allow_mark 1 "$in_history" &
  wait
  case_ ignore_file 1 "FAIL a .gitleaksignore file can hide a secret: use tests/deploy/gitleaks.toml" &
  case_ default 0 "PASS: no secret in the public repo" "branches: 3" &
  case_ config 1 "$in_history" "commits: 4" &
  case_ attribute 1 "$in_history" "commits: 5" &
  wait
  case_ link 0 "PASS: no secret in the public repo" "ok   KAGGLE_API_TOKEN: 0 hits in the tree" "commits: 4" &
  case_ count 1 "FAIL git cannot count the branches, tags, pull requests and commits" &
  case_ not_started 1 "FAIL gitleaks did not complete the scan of the history (exit 125)" &
  case_ files_scanner 1 "$no_history" "FAIL gitleaks found a secret in the work tree, or the scan did not complete" &
  wait
} | tee "$work/result"
[ "$(grep -c '^ok ' "$work/result")" = 25 ] && ! grep -q '^FAIL' "$work/result"
