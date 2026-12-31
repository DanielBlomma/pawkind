#!/usr/bin/env bash
# B-36: the secret scan of the CI job "secrets", with gitleaks and the rules in tests/deploy/gitleaks.toml.
# 1. Each commit of HEAD, also the changes that a merge commit adds. 2. The tracked files.
# The scans print nothing: a finding can show a secret also in a file name. Only fixed status lines go to the log.
# Test: bash tests/ci/secret-scan.test.sh
# Run from the repo root of a full clone (not shallow): bash tests/ci/secret-scan.sh
set -uo pipefail
image=zricethezav/gitleaks:v8.30.1
# Only the rules file can allow a value: an allow comment in a file or a .gitleaksignore file cannot.
opts=(--config /repo/tests/deploy/gitleaks.toml --ignore-gitleaks-allow --redact --no-banner)
if [ -e .gitleaksignore ] || [ -L .gitleaksignore ]; then
  echo "FAIL a .gitleaksignore file can hide a secret: use tests/deploy/gitleaks.toml"; exit 1
fi
status=0
# --text: a git attribute cannot hide the changes of a file.
if docker run --rm -v "$PWD:/repo:ro" "$image" git /repo --log-opts="HEAD --text --diff-merges=first-parent" "${opts[@]}" >/dev/null 2>&1
then echo "ok   no secret in the commits of HEAD"
else echo "FAIL gitleaks found a secret in the commits of HEAD"; status=1; fi
# The tracked files go as a tar stream, because the Docker daemon cannot see each folder of the host.
# The group has no output, because a tar error can also show a file name.
if { git ls-files -z | tar --null -T - -cf - | docker run -i --rm -v "$PWD:/repo:ro" --entrypoint sh "$image" -c \
  "mkdir /scan && tar -xf - -C /scan && gitleaks dir /scan ${opts[*]}"; } >/dev/null 2>&1
then echo "ok   no secret in the tracked files"
else echo "FAIL gitleaks found a secret in the tracked files, or the scan of the files did not work"; status=1; fi
exit $status
