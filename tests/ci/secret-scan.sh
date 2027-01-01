#!/usr/bin/env bash
# B-36: the secret scan of the CI job "secrets", with gitleaks and the rules in tests/deploy/gitleaks.toml.
# 1. Each commit of HEAD, also the changes that a merge commit adds. 2. The tracked files.
# The scans print nothing: a finding can show a secret also in a file name. Only fixed status lines go to the log.
# Test: bash tests/ci/secret-scan.test.sh
# Run from the repo root of a full, stand-alone clone (not shallow, not a linked worktree): bash tests/ci/secret-scan.sh
set -uo pipefail
image=zricethezav/gitleaks:v8.30.1
# Only the rules file can allow a value: an allow comment in a file or a .gitleaksignore file cannot.
opts=(--config /repo/tests/deploy/gitleaks.toml --ignore-gitleaks-allow --redact --no-banner)
if [ -e .gitleaksignore ] || [ -L .gitleaksignore ]; then
  echo "FAIL a .gitleaksignore file can hide a secret: use tests/deploy/gitleaks.toml"; exit 1
fi
status=0
# Only the repo of this folder: when git cannot read .git here, it must not use the repo of a parent folder.
git_here=(git --git-dir=.git --work-tree=.)
incomplete="FAIL gitleaks did not complete the scan of the commits of HEAD"
# B-234: a shallow clone has only the newest commits, thus a scan of its commits proves nothing. The scan needs the clear
# answer "false" of git. A git variable of the caller (for example GIT_DIR) can give the answer of a different repo.
# shellcheck disable=SC2086 # git gives a list of names.
vars=$(git rev-parse --local-env-vars 2>/dev/null) && unset $vars &&
  shallow=$("${git_here[@]}" rev-parse --is-shallow-repository 2>/dev/null) || shallow=unknown
# git says "false" also when it cannot read this file.
if [ -e .git/shallow ] && [ ! -r .git/shallow ]; then shallow=unknown; fi
if [ "$shallow" = true ]; then
  echo "FAIL the git clone is shallow: the check cannot check the full git history"; status=1
elif [ "$shallow" != false ]; then echo "$incomplete"; status=1
else
  # --text: a git attribute cannot hide the changes of a file. --quiet: no download messages of the image.
  # gitleaks exits 0 also when git cannot read the history (for example in a linked worktree, where .git points outside
  # /repo). Thus a pass needs exit 0 and no output (--log-level warn). The output can hold private text: never print it.
  out=$(docker run --rm --quiet -v "$PWD:/repo:ro" "$image" git /repo --log-level warn \
    --log-opts="HEAD --text --diff-merges=first-parent" "${opts[@]}" 2>&1); rc=$?
  if grep -q 'fatal: ' <<< "$out"; then echo "FAIL gitleaks cannot read the git history: git gave a fatal error"; status=1
  elif [ "$rc" = 0 ] && [ -z "$out" ]; then echo "ok   no secret in the commits of HEAD"
  elif [ "$rc" = 1 ] && grep -q 'leaks found' <<< "$out"; then
    echo "FAIL gitleaks found a secret in the commits of HEAD"; status=1
  else echo "$incomplete"; status=1; fi
fi
# The tracked files go as a tar stream, because the Docker daemon cannot see each folder of the host.
# The group has no output, because a tar error can also show a file name.
if { "${git_here[@]}" ls-files -z | tar --null -T - -cf - | docker run -i --rm -v "$PWD:/repo:ro" --entrypoint sh "$image" -c \
  "mkdir /scan && tar -xf - -C /scan && gitleaks dir /scan ${opts[*]}"; } >/dev/null 2>&1
then echo "ok   no secret in the tracked files"
else echo "FAIL gitleaks found a secret in the tracked files, or the scan of the files did not work"; status=1; fi
exit $status
