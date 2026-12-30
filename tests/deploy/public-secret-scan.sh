#!/usr/bin/env bash
# B-137: scan a new, full clone of the public GitHub repo for secrets: all branches, all tags and the commits of all
# pull requests. The checks are in k4-secrets.sh, with a fixed version of gitleaks and the rules of the clone.
# It uses no token. It prints only fixed status lines and counts, because a git or gitleaks message can hold private text.
# Run from the repo root (git, Docker and the internet are necessary):
#   bash tests/deploy/public-secret-scan.sh [URL]
set -uo pipefail
url=${1:-https://github.com/DanielBlomma/pawkind}
check=$PWD/tests/deploy/k4-secrets.sh
stop() { echo "FAIL $1"; exit 1; }
# The folder is below the repo root, because the Docker daemon cannot see each folder of the host (for example /tmp).
work=$(mktemp -d "$PWD/.public-scan.XXXXXX" 2> /dev/null) || stop "cannot make the folder for the clone"
trap 'rm -rf "$work"' EXIT
export work

# Each git command, also in k4-secrets.sh, runs with an empty home folder and none of the variables of the caller. Thus
# no git config, stored password or token of the caller can change the source or the result.
git() {
  env -i PATH="$PATH" HOME="$work/home" GIT_CONFIG_NOSYSTEM=1 GIT_ATTR_NOSYSTEM=1 GIT_TERMINAL_PROMPT=0 git "$@"
}
export -f git

git clone -q --no-checkout "$url" "$work/repo" > /dev/null 2>&1 || stop "git cannot clone the repo"
cd "$work/repo" || stop "git cannot clone the repo"
# refs/pull/*/head is not in a normal clone. refs/public gets a copy of each ref of GitHub.
git fetch -q origin '+refs/*:refs/public/*' > /dev/null 2>&1 || stop "git cannot fetch all branches, tags and pull requests"
[ "$(git rev-parse --is-shallow-repository 2> /dev/null)" = false ] || stop "the clone is shallow: it does not have all commits"
main=$(git rev-parse -q --verify 'refs/public/heads/main^{commit}' 2> /dev/null) || stop "the clone has no branch main"
# The work tree and the rules are those of main, also when the default branch is a different one.
git checkout -q --detach "$main" > /dev/null 2>&1 || stop "git cannot check out the commit of main"

count() { git for-each-ref --format=x "$1" 2> /dev/null | wc -l 2> /dev/null; }
branches=$(count refs/public/heads) && tags=$(count refs/public/tags) && pulls=$(count 'refs/public/pull/*/head') &&
  commits=$(git rev-list --all --count 2> /dev/null) || stop "git cannot count the branches, tags, pull requests and commits"
scanner=$(sed -n 's/^image=//p' "$check" 2> /dev/null) || stop "cannot read the version of the scanner"
echo "scanner: $scanner"
echo "commit of main: $main"
echo "branches: $branches"
echo "tags: $tags"
echo "pull requests: $pulls"
echo "commits: $commits"

bash "$check" 2> /dev/null | grep -E '^(ok  |FAIL|skip) '
[ "${PIPESTATUS[0]}" = 0 ] || stop "the scan found a secret or did not complete"
echo "PASS: no secret in the public repo"
