#!/usr/bin/env bash
# Checks that each "uses: owner/repo@ref" in the CI workflows points to a tag or a branch
# that exists on GitHub. GitHub cannot start a job when a ref does not exist.
# Run from the repository root: bash tests/ci/check-action-refs.sh
set -euo pipefail
status=0
refs=$(grep -hoE 'uses:[[:space:]]*[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+@[^[:space:]#]+' .github/workflows/*.yml \
  | sed -E 's/uses:[[:space:]]*//' | sort -u)
for use in $refs; do
  repo=${use%@*}
  ref=${use#*@}
  if git ls-remote --exit-code "https://github.com/$repo" "refs/tags/$ref" "refs/heads/$ref" >/dev/null; then
    echo "ok      $use"
  else
    echo "MISSING $use (no tag or branch '$ref' in github.com/$repo)"
    status=1
  fi
done
exit $status
