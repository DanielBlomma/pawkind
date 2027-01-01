"""B-236: the job purge of .github/workflows/deploy.yml with a fake gcloud, and the daily schedule.

The test runs each "run" step as GitHub does (bash -e, GITHUB_ENV, GITHUB_OUTPUT) and stops at the first failed step.
It needs no images and no network. k1-trigger.sh proves which job starts for each event. Run from the repo root:
  uv run --project services/api --with pyyaml python tests/deploy/purge-steps.py
"""

import json
import os
import re
import shlex
import subprocess
import sys
import tempfile
from pathlib import Path

import yaml

flow = yaml.safe_load(Path(".github/workflows/deploy.yml").read_text(encoding="utf-8"))
job = flow["jobs"].get("purge") or sys.exit("FAIL deploy.yml has no job purge")
VARS = {"GCP_PROJECT_ID": "proj-x", "GCP_WORKLOAD_IDENTITY_PROVIDER": "provider-x", "GCP_SERVICE_ACCOUNT": "account-x"}
GATE = "steps.setup.outputs.purge == 'true'"
REGION = "--region asia-southeast1"
IMAGE = "asia-southeast1-docker.pkg.dev/proj-x/pawkind/api@sha256:" + "a" * 64
# As Cloud Run gives it: an entry with only a tag has no percent.
PREVIEW, LIVE = {"revisionName": "api-preview", "tag": "new"}, {"revisionName": "api-live", "percent": 100}
# The fake gcloud writes each command to CALLS. At the command that starts with MOCK_FAIL it gives its normal data and
# then fails, thus only its exit status shows the failure.
GCLOUD = """#!/bin/sh
echo "gcloud $*" >> "$CALLS"
case "$*" in
  "run services describe pawkind-api "*"--format json") echo "$MOCK_SERVICE" ;;
  "run revisions describe api-live "*"--format value(status.imageDigest)") echo "$MOCK_IMAGE" ;;
  "run jobs deploy pawkind-purge "*) ;;
  *) echo "fake gcloud: unknown command $*" >&2; exit 2 ;;
esac
case "gcloud $*" in "$MOCK_FAIL"*) echo "fake gcloud: failed" >&2; exit 42 ;; esac
"""
LOGIN = ["uses google-github-actions/auth@v3", "uses google-github-actions/setup-gcloud@v3"]
SERVICE = f"gcloud run services describe pawkind-api {REGION} --format json"
REVISION = f"gcloud run revisions describe api-live {REGION} --format value(status.imageDigest)"
DATABASE = (
    "--service-account pawkind-run@proj-x.iam.gserviceaccount.com"
    " --set-cloudsql-instances proj-x:asia-southeast1:pawkind-staging"
    " --set-env-vars DATABASE_URL=postgresql+psycopg://,PGHOST=/cloudsql/proj-x:asia-southeast1:pawkind-staging,"
    "PGUSER=pawkind,PGDATABASE=pawkind --set-secrets PGPASSWORD=pawkind-db-password:latest"
)
PURGE = (
    f"gcloud run jobs deploy pawkind-purge {REGION} --image {IMAGE} --command python --args=-m,app.events.purge"
    f" {DATABASE} --max-retries 0 --task-timeout 10m --execute-now --wait"
)
ALL = [*LOGIN, SERVICE, REVISION, PURGE]


def expand(value, repo_vars):
    """The value with its expressions. The job can use only the repo variables."""
    return re.sub(r"\$\{\{ vars\.(\w+) \}\}", lambda m: repo_vars.get(m.group(1), ""), str(value))


def pairs(path):
    return dict(line.split("=", 1) for line in path.read_text().splitlines())


def run_job(tmp, repo_vars, fail, traffic, image):
    """Runs the steps of the job. Gives (success, the commands and actions, the output)."""
    (tmp / "gcloud").write_text(GCLOUD)
    (tmp / "gcloud").chmod(0o755)
    calls, github_env, output = tmp / "calls", tmp / "env", tmp / "output"
    for path in (calls, github_env, output):
        path.write_text("")
    env = {"PATH": f"{tmp}:{os.environ['PATH']}", "CALLS": str(calls), "MOCK_FAIL": fail, "MOCK_IMAGE": image}
    env |= {"MOCK_SERVICE": json.dumps({"status": {"traffic": traffic}})}
    env |= {"GITHUB_ENV": str(github_env), "GITHUB_OUTPUT": str(output)}
    env |= {k: expand(v, repo_vars) for k, v in flow["env"].items()}
    printed, known = "", {}
    for step in job["steps"]:
        if step.get("if") not in (None, GATE):
            sys.exit(f"FAIL the test does not know the step condition {step['if']}")
        if step.get("if") and known.get("setup", {}).get("purge") != "true":
            continue
        if "uses" in step:
            with calls.open("a") as log:
                log.write(f"uses {step['uses']}\n")
            if f"uses {step['uses']}" == fail:
                return False, calls.read_text().splitlines(), printed
            continue
        output.write_text("")
        step_env = {**env, **pairs(github_env), **{k: expand(v, repo_vars) for k, v in step.get("env", {}).items()}}
        command = ["bash", "--noprofile", "--norc", "-e", "-c", step["run"]]
        result = subprocess.run(command, env=step_env, capture_output=True, text=True)
        printed += result.stdout + result.stderr
        known[step.get("id")] = pairs(output)
        if result.returncode != 0:
            return False, calls.read_text().splitlines(), printed
    return True, calls.read_text().splitlines(), printed


def report(name, problems):
    print(f"{'FAIL' if problems else 'ok  '} {name}" + "".join(f"\n     {p}" for p in problems))
    return not problems


def case(name, want_ok, want_calls, text="", repo_vars=VARS, fail="nothing", traffic=(LIVE,), image=IMAGE):
    with tempfile.TemporaryDirectory() as tmp:
        ok, calls, printed = run_job(Path(tmp), repo_vars, fail, list(traffic), image)
    problems = [] if ok == want_ok else [f"job success {ok}, expected {want_ok}: {printed}"]
    problems += [] if calls == want_calls else [f"the commands are {calls}, expected {want_calls}"]
    problems += [] if text in printed else [f"the output does not have: {text}"]
    return report(name, problems)


def equal(name, value, want):
    return report(name, [] if value == want else [f"{value}, expected {want}"])


def group(event):
    """The concurrency group of an event. The expression must have the form A && B || C."""
    form = r"\$\{\{ github\.event_name == '(\w+)' && '([\w-]+)' \|\| '([\w-]+)' \}\}"
    match = re.fullmatch(form, flow["concurrency"]["group"])
    return match and (match[2] if event == match[1] else match[3])


def migrate_database():
    """The account, the database and the password of the job pawkind-migrate, from the job deploy."""
    steps = {step.get("name"): step.get("run", "") for step in flow["jobs"]["deploy"]["steps"]}
    with tempfile.TemporaryDirectory() as tmp:
        github_env = Path(tmp, "env")
        env = {"PATH": os.environ["PATH"], "GITHUB_ENV": str(github_env), "SHA": "1"}
        env |= {k: expand(v, VARS) for k, v in flow["env"].items()}
        subprocess.run(["bash", "-e", "-c", steps["Set the names"]], env=env, check=True)
        script = 'gcloud() { echo "$*"; }\n' + steps["Migrate the database and load the demo fixtures"]
        command = subprocess.run(["bash", "-e", "-c", script], env={**env, **pairs(github_env)}, check=True,
                                 capture_output=True, text=True).stdout
    return options(command)


def options(command):
    words = shlex.split(command)
    names = ("--service-account", "--set-cloudsql-instances", "--set-env-vars", "--set-secrets")
    return {name: words[words.index(name) + 1] for name in names}


NOTICE = ("::notice title=Daily purge skipped::The repo variables GCP_PROJECT_ID, GCP_WORKLOAD_IDENTITY_PROVIDER and"
          " GCP_SERVICE_ACCOUNT are not all set. Do the steps in docs/deploy.md")
ERROR = "::error title=Daily purge failed::"
NO_REVISION = f"{ERROR}pawkind-api does not have exactly one revision with traffic."
NO_IMAGE = f"{ERROR}Cloud Run gave no image digest for api-live."
on = flow.get("on") or flow[True]
results = [
    equal("the schedule is one time each day", on.get("schedule"), [{"cron": "17 19 * * *"}]),
    equal("the daily run has a concurrency group of its own", [group("schedule"), group("workflow_run")],
          ["purge-staging", "deploy-staging"]),
    equal("the daily run has only the permission to log in", job["permissions"], {"id-token": "write"}),
    equal("no part of the job continues after an error",
          [part for part in (job, *job["steps"]) if "continue-on-error" in part], []),
    equal("the purge uses the account and the database of pawkind-migrate", options(PURGE), migrate_database()),
    case("the purge runs with the image of staging, and the job waits for the result", True, ALL),
    case("a preview revision with no traffic is first: the purge uses the revision with traffic", True, ALL,
         traffic=(PREVIEW, LIVE)),
    *(case(f"{name} is not set: a notice, no login and no command", True, [], NOTICE, repo_vars={**VARS, name: ""})
      for name in VARS),
    case("no variable is set: a notice, no login and no command", True, [], NOTICE, repo_vars={}),
    *(case(f"a failure of: {' '.join(call.split()[:5])}: the job fails", False, ALL[: i + 1], fail=call)
      for i, call in enumerate(ALL)),
    case("no revision has traffic: the job fails", False, ALL[:3], NO_REVISION, traffic=(PREVIEW,)),
    case("two revisions have traffic: the job fails", False, ALL[:3], NO_REVISION,
         traffic=({**LIVE, "percent": 50}, {"revisionName": "api-old", "percent": 50})),
    case("no image digest: the job fails", False, ALL[:4], NO_IMAGE, image=""),
    case("the image has only a tag: the job fails", False, ALL[:4], NO_IMAGE, image=IMAGE.split("@")[0] + ":1"),
]
sys.exit(0 if all(results) else 1)
