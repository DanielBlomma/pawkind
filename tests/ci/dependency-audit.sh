#!/usr/bin/env bash
# B-36: the dependency audit of the CI job "audit". It checks the Python packages of services/api,
# services/workflows and ml (uv.lock) and the npm packages of the pnpm workspace (pnpm-lock.yaml, with apps/web).
# It prints each finding and fails only on a critical finding (tests/ci/audit_report.py).
# Run from the repo root: bash tests/ci/dependency-audit.sh
set -uo pipefail
image=ghcr.io/google/osv-scanner:v2.8.1
locks=(services/api/uv.lock services/workflows/uv.lock ml/uv.lock pnpm-lock.yaml)
args=()
for lock in "${locks[@]}"; do args+=(-L "/src/$lock"); done
report=$(mktemp)
trap 'rm -f "$report"' EXIT
# Exit 0: no finding. Exit 1: findings. Other: the scan did not work.
docker run --rm -v "$PWD:/src:ro" "$image" scan source "${args[@]}" --format json > "$report"
code=$?
if [ "$code" -gt 1 ]; then echo "FAIL osv-scanner stopped with exit code $code"; exit 1; fi
python3 -I tests/ci/audit_report.py "$report"
