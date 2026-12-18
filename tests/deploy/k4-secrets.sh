#!/usr/bin/env bash
# B-25 criterion 4: no secret in the git history of the repo, and no secret in the given log files.
# Run from the repo root: bash tests/deploy/k4-secrets.sh [LOG_DIR]
# It never prints a secret: gitleaks redacts, and the other checks print only counts and file names.
set -uo pipefail
status=0
fail() { echo "FAIL $1"; status=1; }
# gitleaks ARGS...: the repo is /repo, and the folder LOGS (when set) is /logs.
gitleaks() { docker run --rm -v "$PWD:/repo:ro" ${LOGS:+-v "$LOGS:/logs:ro"} zricethezav/gitleaks:latest \
  "$@" --config /repo/tests/deploy/gitleaks.toml --redact --no-banner --log-level warn; }

# 1. gitleaks on each commit of each branch (keys, tokens, private keys, passwords in URLs).
if gitleaks git /repo --log-opts=--all; then echo "ok   gitleaks: no secret in $(git rev-list --all | wc -l) commits"; else fail "gitleaks found a secret in the history"; fi

# 2. The real secrets of the environment, compared as fixed strings, in each version of each file.
history() { git log --all -p --no-color --no-ext-diff; }
for name in KAGGLE_API_TOKEN OPENAI_API_KEY; do
  value=${!name:-}
  if [ -z "$value" ]; then echo "skip $name: not in the environment"; continue; fi
  hits=$(grep -cFf <(printf '%s\n' "$value") < <(history))
  if [ "$hits" = 0 ]; then echo "ok   $name: 0 hits in the history"; else fail "$name: $hits hits in the history"; fi
done

# 3. Database URLs with a password. Only the throwaway CI password and placeholders are allowed.
urls=$(history | grep -oE 'postgres(ql)?(\+[a-z0-9]+)?://[^:/@ "]+:[^@ "]+@' | sort -u)
bad=$(grep -vxE 'postgresql\+psycopg://(pawkind:pawkind-ci|USER:PASSWORD|\$\{POSTGRES_USER\}:\$\{POSTGRES_PASSWORD\})@' <<<"$urls" | grep -c .)
if [ "$bad" = 0 ]; then echo "ok   database URLs: only the CI and placeholder passwords"; else fail "database URLs: $bad with an unknown password"; fi

# 4. The workflows use no repo secret and do not print the environment.
if grep -nE 'secrets\.|printenv|set -x|^\s*env\s*$' .github/workflows/*.yml; then fail "a workflow reads a secret or prints the environment"
else echo "ok   workflows: no secrets.*, no printenv, no set -x"; fi

# 5. Optional: the log files of runs (for example of act or of the deploy steps).
if [ -n "${1:-}" ]; then
  if LOGS=$(cd "$1" && pwd) gitleaks dir /logs; then echo "ok   gitleaks: no secret in $1"
  else fail "gitleaks found a secret in $1"; fi
  for name in KAGGLE_API_TOKEN OPENAI_API_KEY; do
    [ -n "${!name:-}" ] || continue
    if grep -rqFf <(printf '%s\n' "${!name}") "$1"; then fail "$name is in $1"; else echo "ok   $name: not in $1"; fi
  done
fi
exit $status
