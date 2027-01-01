#!/usr/bin/env bash
# B-25 criterion 1 and B-236: which job of .github/workflows/deploy.yml starts for a CI workflow_run event and for the
# daily schedule event.
# act (nektos/act) evaluates the job conditions in a dry run. Run from the repo root:
#   ACT=path/to/act bash tests/deploy/k1-trigger.sh
# act takes github.repository from the origin of the clone, so the test uses a temporary clone.
set -uo pipefail
act=${ACT:-act}
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
git clone -q . "$tmp/r" && git -C "$tmp/r" remote set-url origin https://github.com/Danielblomma/pawkind.git
all_vars=(--var GCP_PROJECT_ID=p --var GCP_WORKLOAD_IDENTITY_PROVIDER=w --var GCP_SERVICE_ACCOUNT=s)
two_vars=(--var GCP_PROJECT_ID=p --var GCP_WORKLOAD_IDENTITY_PROVIDER=w)
status=0

event() { # conclusion event branch repo
  printf '{"workflow_run":{"conclusion":"%s","event":"%s","head_branch":"%s","head_sha":"%s","head_repository":{"full_name":"%s"}}}' \
    "$1" "$2" "$3" "$(git rev-parse HEAD)" "$4" > "$tmp/event.json"
}
trigger=workflow_run
act_run() { (cd "$tmp/r" && "$act" "$trigger" -W .github/workflows/deploy.yml -e "$tmp/event.json" \
  -P ubuntu-latest=catthehacker/ubuntu:act-latest --pull=false "$@" 2>&1); }
# The jobs that start ("deploy", "skip", "purge" or "none"). act prints "Start image" for a job that starts and
# "Skipping job" for a job that does not. "error" when act did not decide for each job of the file.
# B-136: in a dry run the smoke check gives no tag name, thus the job "release" never starts here.
# The job names come from the file, thus the workflow_run cases also run on the code before B-236 (with no job purge).
all_jobs=$(sed -n '/^jobs:/,$p' .github/workflows/deploy.yml | grep -oE '^  [a-z]+:$' | tr -d ' :' | sort | tr '\n' ' ')
jobs_that_start() {
  local log started skipped
  log=$(act_run -n -v "$@")
  started=$(grep "Start image" <<<"$log" | sed -E 's/.*\[Deploy staging\/([a-z]+) *\].*/\1/' | sort -u)
  skipped=$(grep -oE "Skipping job '[a-z]+'" <<<"$log" | cut -d"'" -f2 | sort -u)
  [ "$(printf '%s\n%s\n' "$started" "$skipped" | grep . | sort | tr '\n' ' ')" = "$all_jobs" ] || { echo "error "; return; }
  echo "${started:-none}" | tr '\n' ' '
}
check() { # NAME EXPECTED CONCLUSION EVENT BRANCH REPO [act vars...]
  local name=$1 want=$2
  event "$3" "$4" "$5" "$6"
  shift 6
  got=$(jobs_that_start "$@")
  if [ "$got" = "$want " ]; then echo "ok   $name: $want"; else echo "FAIL $name: expected $want, got $got"; status=1; fi
}

repo=Danielblomma/pawkind
check "green push to main"            deploy success   push         main    $repo "${all_vars[@]}"
check "red CI on main"                none   failure   push         main    $repo "${all_vars[@]}"
check "cancelled CI on main"          none   cancelled push         main    $repo "${all_vars[@]}"
check "green pull request"            none   success   pull_request main    $repo "${all_vars[@]}"
check "green push to another branch"  none   success   push         feature $repo "${all_vars[@]}"
check "green push from a fork"        none   success   push         main    fork/pawkind "${all_vars[@]}"
check "no variables, green main"      skip   success   push         main    $repo
check "2 of 3 variables, green main"  skip   success   push         main    $repo "${two_vars[@]}"
check "no variables, red CI"          none   failure   push         main    $repo
check "no variables, other branch"    none   success   push         feature $repo

# A real run of the skip job must give the notice with the 3 variable names and docs/deploy.md.
event success push main $repo
log=$(act_run -j skip)
if grep -q "::notice title=Staging deploy skipped::The repo variables GCP_PROJECT_ID, GCP_WORKLOAD_IDENTITY_PROVIDER and GCP_SERVICE_ACCOUNT are not all set. Do the steps in docs/deploy.md" <<<"$log" \
  && grep -q "Job succeeded" <<<"$log"; then echo "ok   skip job: notice and success"
else echo "FAIL skip job: no notice or no success"; echo "$log" | tail -5; status=1; fi

# B-236: the daily schedule starts only the job purge, with and without the 3 variables.
trigger=schedule
echo '{"schedule":"17 19 * * *"}' > "$tmp/event.json"
check_daily() { # NAME [act vars...]
  local got
  got=$(jobs_that_start "${@:2}")
  if [ "$got" = "purge " ]; then echo "ok   $1: purge"
  else echo "FAIL $1: got $got, expected purge"; status=1; fi
}
check_daily "daily schedule" "${all_vars[@]}"
check_daily "daily schedule, no variables"

# A real run of the job purge with no variables must give the notice and pass.
log=$(act_run -j purge)
if grep -q "::notice title=Daily purge skipped::" <<<"$log" && grep -q "Job succeeded" <<<"$log"; then
  echo "ok   purge job with no variables: notice and success"
else echo "FAIL purge job with no variables: no notice or no success"; echo "$log" | tail -5; status=1; fi
exit $status
