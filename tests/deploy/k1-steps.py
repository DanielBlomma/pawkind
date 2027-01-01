"""B-25 criterion 1, B-81 criteria 1 and 3, the B-33 web server proof and the B-136 release tag: the steps of the jobs
deploy and release in .github/workflows/deploy.yml, with mock gh, gcloud and docker.

The test runs each "run" step as GitHub does (bash -e, GITHUB_ENV, GITHUB_OUTPUT) and stops at the first failed
step. The job release starts only when the job deploy passed and its condition is true. The mocks write each command to a log. The smoke check is the real infra/smoke-check.sh against the running
images. Run from the repo root, with the images up (README, "Container images"):
  python3 -I tests/deploy/k1-steps.py http://127.0.0.1:WEB_PORT http://127.0.0.1:API_PORT
"""

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

import yaml

WEB, API = sys.argv[1], sys.argv[2]
SHA = "1" * 40
CLOSED = "http://127.0.0.1:9"
flow = yaml.safe_load(Path(".github/workflows/deploy.yml").read_text(encoding="utf-8"))
job = flow["jobs"]["deploy"]
GATE = "steps.newest.outputs.deploy == 'true'"
MOCKS = {
    "gh": 'echo "gh $*" >> "$CALLS"; case "gh $*" in "$MOCK_FAIL"*) exit 1 ;; esac; exec python3 "$GH" "$@"',
    # B-86: "docker save" gives an archive with one layer, as tests/deploy/no-model-file.py reads it. The layer of the
    # image MOCK_BAD_IMAGE has a private model file.
    "docker": 'echo "docker $*" >> "$CALLS"; case "docker $*" in "$MOCK_FAIL"*) exit 1 ;; esac; [ "$1" != save ] || exec python3 "$SAVE" "$2"',
    # B-86, B-166: infra/adoption-model.sh and infra/species-model.sh ask the private bucket: 403, and no network. Other
    # URLs (the smoke check) go to the real curl.
    "curl": f"""case "$*" in
  *storage.googleapis.com*) echo "curl $*" >> "$CALLS"; printf 403 ;;
  # B-136: this page of the web app gives 404.
  *"$MOCK_BAD_PAGE") printf '404 text/html'; exit 22 ;;
  *) exec {shutil.which("curl")} "$@" ;;
esac""",
    "gcloud": """echo "gcloud $*" >> "$CALLS"
case "gcloud $*" in "$MOCK_FAIL"*) exit 1 ;; esac
case "$*" in
  # B-166: the bucket has only the models of MODELS.
  "storage objects describe"*) for model in $MODELS; do case "$4" in */"$model"/*) exit 0 ;; esac; done; exit 1 ;;
  "run jobs deploy"*) exit "$MIGRATE_EXIT" ;;
  "run services describe pawkind-api"*) echo "$MOCK_API" ;;
  # B-139: on the first deploy, the web app exists only after its deploy.
  "run services describe pawkind-web"*) [ -z "$FIRST_DEPLOY" ] || grep -q "run deploy pawkind-web" "$CALLS" || exit 1
    echo "$MOCK_WEB" ;;
esac""",
}
EXPR = {
    "vars.GCP_PROJECT_ID": "proj-x",
    "github.event.workflow_run.head_sha": SHA,
    "github.token": "dummy",
    "vars.GEMINI_SECRET_EXISTS": "",
    "vars.WEB_SERVER_PROOF_EXISTS": "",
}
DB_SECRET = "PGPASSWORD=pawkind-db-password:latest"
KEY_SECRET = "GEMINI_API_KEY=gemini-api-key:latest"
PROOF_REF = "WEB_SERVER_PROOF=pawkind-web-server-proof:1"


RELEASE_GATE = "needs.deploy.outputs.release_tag != ''"


def expand(value, outputs=None):
    """The value with its expressions. outputs: the outputs of each step or job, for example outputs["steps.smoke"]."""
    def one(match):
        key = match.group(1).strip()
        source, dot, name = key.partition(".outputs.")
        if dot and outputs is not None:
            return outputs.get(source, {}).get(name, "")
        if key not in EXPR:
            sys.exit(f"FAIL: the test does not know the expression {key}")
        return EXPR[key]

    return re.sub(r"\$\{\{(.*?)\}\}", one, str(value))


def read_pairs(path):
    lines = Path(path).read_text().splitlines()
    return dict(line.split("=", 1) for line in lines if "=" in line)


SAVE = """import io, os, sys, tarfile
def tar(files):
    data = io.BytesIO()
    with tarfile.open(fileobj=data, mode="w") as archive:
        for name, body in files.items():
            info = tarfile.TarInfo(name)
            info.size = len(body)
            archive.addfile(info, io.BytesIO(body))
    return data.getvalue()
name = "app/m.weights.json" if sys.argv[1] == os.environ.get("MOCK_BAD_IMAGE") else "app/readme.txt"
sys.stdout.buffer.write(tar({"layer.tar": tar({name: b"{}"})}))
"""


# B-136: the parts of the GitHub API that the workflow uses. The tags are in the JSON file TAGS. As on GitHub, a new
# ref that exists gives an error. Each other command or option is an error. GH_FAIL is a part of the path that fails.
GH = """import json, os, subprocess, sys
from pathlib import Path
command, *rest = sys.argv[1:]
paths, fields, jq = [], {}, "."
while rest:
    flag = rest.pop(0)
    if flag == "--jq":
        jq = rest.pop(0)
    elif flag == "-f":
        key, value = rest.pop(0).split("=", 1)
        fields[key] = value
    elif not flag.startswith("-"):
        paths.append(flag)
    elif flag not in ("--paginate", "--silent"):
        sys.exit(f"mock gh: unknown option {flag}")
[path] = paths
fail, repo = os.environ["GH_FAIL"], "repos/" + os.environ["GITHUB_REPOSITORY"]
if command != "api" or not path.startswith(repo + "/") or (fail and fail in path):
    sys.exit(f"mock gh: HTTP 403 {path}")
path, store = path[len(repo):], Path(os.environ["TAGS"])
tags = json.loads(store.read_text())
if path == "/commits/main" and not fields:
    # B-136: main can get a newer commit after the first question.
    asked = Path(os.environ["CALLS"]).read_text().count("/commits/main")
    answer = {"sha": os.environ["MAIN_SHA" if asked == 1 else "GITHUB_SHA"]}
elif path.startswith("/git/matching-refs/tags/") and not fields:
    prefix = path.removeprefix("/git/matching-refs/tags/")
    answer = [{"ref": f"refs/tags/{t}", "object": {"sha": sha}} for t, sha in sorted(tags.items()) if t.startswith(prefix)]
elif path == "/git/refs" and set(fields) == {"ref", "sha"} and fields["ref"].startswith("refs/tags/"):
    name = fields["ref"].removeprefix("refs/tags/")
    if name in tags:
        sys.exit("mock gh: HTTP 422 Reference already exists")
    store.write_text(json.dumps({**tags, name: fields["sha"]}))
    sys.exit()
else:
    sys.exit(f"mock gh: HTTP 404 {path} {fields}")
sys.exit(subprocess.run(["jq", "-r", jq], input=json.dumps(answer), text=True).returncode)
"""


def run_steps(job, env, files, known, printed):
    """Runs the steps of one job. Adds the outputs of its steps to known. Gives True when all steps passed."""
    files["GITHUB_ENV"].write_text("")
    env = {**env, **{k: expand(v) for k, v in {**flow["env"], **job["env"]}.items()}}
    for step in job["steps"]:
        gate = step.get("if")
        if gate not in (None, GATE):
            sys.exit(f"FAIL: the test does not know the step condition {gate}")
        if gate and known.get("steps.newest", {}).get("deploy") != "true":
            continue
        if "uses" in step:
            with open(files["calls"], "a") as log:
                log.write(f"uses {step['uses']} {expand(step.get('with', {}).get('ref', ''))}\n")
            if f"uses {step['uses']}".startswith(env["MOCK_FAIL"]):
                return False
            continue
        files["GITHUB_OUTPUT"].write_text("")
        step_env = {**env, **read_pairs(files["GITHUB_ENV"])}
        step_env |= {k: expand(v, known) for k, v in step.get("env", {}).items()}
        # The default shell of GitHub has no pipefail.
        result = subprocess.run(["bash", "--noprofile", "--norc", "-e", "-c", step["run"]], env=step_env, capture_output=True, text=True)
        printed.append(f"## {step.get('name', '')}\n{result.stdout}\n## stderr\n{result.stderr}")
        known["steps." + step.get("id", "")] = read_pairs(files["GITHUB_OUTPUT"])
        if result.returncode != 0:
            return False
    return True


def run_job(tmp, main_sha=SHA, gh_fail="", migrate_exit="0", web=WEB, gemini="", proxy="", bad_image="", first="", models="",
            tags=None, old_outputs=None, main_later=None, fail="no command", bad_page="no page"):
    """Runs the job deploy and then the job release. Gives (success, the logged commands, the step summary, the output).
    tags: the tags on GitHub ({name: commit}); the run changes them. old_outputs: run only the job release again, with
    these outputs of the job deploy. main_later: the newest commit of main after the first question. fail: the start of
    the command or the action that fails. bad_page: the end of the address that gives 404."""
    EXPR["vars.GEMINI_SECRET_EXISTS"] = gemini
    EXPR["vars.WEB_SERVER_PROOF_EXISTS"] = proxy
    # In a workflow_run event, github.sha is the newest commit of main, not the commit that CI tested.
    EXPR["github.sha"] = main_later or main_sha
    tmp = Path(tmp)
    mock = tmp / "bin"
    mock.mkdir(exist_ok=True)
    for name, body in MOCKS.items():
        (mock / name).write_text(f"#!/bin/sh\n{body}\n")
        (mock / name).chmod(0o755)
    files = {k: tmp / k for k in ("GITHUB_ENV", "GITHUB_OUTPUT", "GITHUB_STEP_SUMMARY", "calls", "TAGS")}
    for path in files.values():
        path.write_text("")
    files["TAGS"].write_text(json.dumps(tags or {}))
    (tmp / "gh.py").write_text(GH)
    (tmp / "save.py").write_text(SAVE)
    # B-81: no secret of the host goes into the mock deploy: only PATH and HOME of the host, and test values.
    host = {k: os.environ[k] for k in ("PATH", "HOME") if k in os.environ}
    env = {**host, "PATH": f"{mock}:{os.environ['PATH']}", "CALLS": str(files["calls"])}
    env |= {k: str(v) for k, v in files.items() if k.startswith("GITHUB")}
    env |= {"GITHUB_REPOSITORY": "Danielblomma/pawkind", "MAIN_SHA": main_sha, "GH_FAIL": gh_fail}
    env |= {"GITHUB_SHA": main_later or main_sha, "MOCK_FAIL": fail, "MOCK_BAD_PAGE": bad_page}
    env |= {"MIGRATE_EXIT": migrate_exit, "MOCK_API": API, "MOCK_WEB": web}
    env |= {"GH": str(tmp / "gh.py"), "TAGS": str(files["TAGS"])}
    env |= {"SAVE": str(tmp / "save.py"), "MOCK_BAD_IMAGE": bad_image}
    env |= {"FIRST_DEPLOY": first, "MODELS": models}
    ok, printed, outputs = True, [], old_outputs
    if old_outputs is None:
        known = {}
        ok = run_steps(job, env, files, known, printed)
        outputs = {k: expand(v, known) for k, v in job.get("outputs", {}).items()}
    release = flow["jobs"].get("release")
    if release and (release["needs"], release["if"]) != ("deploy", RELEASE_GATE):
        sys.exit("FAIL: the test does not know the condition of the job release")
    if release and ok and outputs.get("release_tag"):
        ok = run_steps(release, env, files, {"needs.deploy": outputs}, printed)
    if tags is not None:
        now = json.loads(files["TAGS"].read_text())
        tags.clear()  # A tag that the run deleted must not stay in the result.
        tags.update(now)
    calls = files["calls"].read_text().splitlines()
    return ok, calls, files["GITHUB_STEP_SUMMARY"].read_text(), "\n".join(printed)


def index(calls, start):
    found = [i for i, call in enumerate(calls) if call.startswith(start)]
    return found[0] if len(found) == 1 else -1


def flags(call):
    """The value of each --set-* flag of a gcloud command."""
    return dict(re.findall(r"(--set-[a-z-]+) (\S+)", call))


DB_KEYS = ("DATABASE_URL", "PGHOST", "PGUSER", "PGDATABASE")


def env_pairs(value):
    """The KEY=value pairs of a --set-env-vars value."""
    return dict(pair.split("=", 1) for pair in value.split(",") if "=" in pair)


def same_database(migrate, api):
    """B-81: the API service (and its worker) uses the Cloud SQL instance, the settings and the password of the
    migrate job. The values must be equal, not only a part of the value. The API can have more settings (B-23)."""
    m, a = flags(migrate), flags(api)
    same = "--set-cloudsql-instances" in m and m["--set-cloudsql-instances"] == a.get("--set-cloudsql-instances")
    m_env, a_env = env_pairs(m.get("--set-env-vars", "")), env_pairs(a.get("--set-env-vars", ""))
    same = same and all(k in m_env and m_env[k] == a_env.get(k) for k in DB_KEYS)
    password = [s for s in m.get("--set-secrets", "").split(",") if s.startswith("PGPASSWORD=")]
    return same and password == [DB_SECRET] and DB_SECRET in a.get("--set-secrets", "").split(",")


def check_full(calls, summary, api_refs=DB_SECRET, web_flags="--clear-secrets"):
    reg = "asia-southeast1-docker.pkg.dev/proj-x/pawkind"
    web_img, api_img = f"{reg}/web:{SHA}", f"{reg}/api:{SHA}"
    order = [
        f"uses actions/checkout@v7 {SHA}",
        f"docker build -f apps/web/Dockerfile -t {web_img} .",
        f"docker build --build-context workflows=services/workflows -t {api_img} services/api",
        f"docker push {web_img}",
        f"docker push {api_img}",
        f"gcloud run jobs deploy pawkind-migrate --region asia-southeast1 --image {api_img}",
        f"gcloud run deploy pawkind-api --region asia-southeast1 --image {api_img}",
        f"gcloud run deploy pawkind-web --region asia-southeast1 --image {web_img}",
    ]
    places = [index(calls, start) for start in order]
    problems = [order[i] for i, place in enumerate(places) if place < 0]
    if places != sorted(places):
        problems.append(f"wrong order: {places}")
    migrate = calls[places[5]] if places[5] >= 0 else ""
    if "--execute-now --wait" not in migrate or "/app/migrate-and-seed.sh" not in migrate:
        problems.append("the migrate job does not run and wait")
    api = calls[places[6]] if places[6] >= 0 else ""
    if not api.endswith(f"--set-secrets {api_refs}"):
        problems.append(f"the API does not get exactly the Secret Manager refs {api_refs}")
    if "--min-instances 0 --max-instances 1 " not in api:
        problems.append("the API (and its worker) is not min 0 and max 1 instance")
    if "cpu-throttling" in api:
        problems.append("the API deploy changes the CPU throttling (the local proof of criterion 2 has no throttling)")
    if not same_database(migrate, api):
        problems.append("the API and the worker do not use the database of the migrate job")
    web = calls[places[7]] if places[7] >= 0 else ""
    if f"API_URL={API}" not in web:
        problems.append("the web app does not get API_URL of the API")
    if not web.endswith(f"--set-env-vars API_URL={API} {web_flags}"):
        problems.append(f"the web app does not end with {web_flags}")
    if f"Staging: {WEB} (API: {API}), commit {SHA}" not in summary:
        problems.append("the summary has no staging URL")
    return problems


def web_url_of_the_api(calls, summary, first=False):
    """B-139: the API gets WEB_URL of the web app (the Share kit links): with its deploy, or on the first deploy
    with one update after the web deploy."""
    problems = check_full(calls, summary)
    api = next((c for c in calls if c.startswith("gcloud run deploy pawkind-api")), "")
    updates = [c for c in calls if c.startswith("gcloud run services update pawkind-api")]
    given = env_pairs(flags(api).get("--set-env-vars", "")).get("WEB_URL")
    want = [f"gcloud run services update pawkind-api --region asia-southeast1 --update-env-vars WEB_URL={WEB}"]
    if (given, updates) != ((None, want) if first else (WEB, [])):
        problems.append(f"WEB_URL of the API: deploy {given}, updates {updates}")
    if first and calls.index(want[0]) < index(calls, "gcloud run deploy pawkind-web"):
        problems.append("the update of WEB_URL is before the web deploy")
    return problems


MODEL_KEYS = {
    "adoption": {"ADOPTION_MANIFEST_PATH", "ADOPTION_MODEL_PATH"},
    "species": {"SPECIES_MANIFEST_PATH", "SPECIES_MANIFEST_SHA256", "SPECIES_MODEL_PATH", "SPECIES_ONNX_PATH"},
}


def models_of_the_api(calls, summary, models):
    """B-166: the API deploy has the settings of exactly these models, and one read-only mount for all of them."""
    problems = check_full(calls, summary)
    api = next((c for c in calls if c.startswith("gcloud run deploy pawkind-api")), "")
    given = {key for key in env_pairs(flags(api).get("--set-env-vars", "")) if key.startswith(("ADOPTION", "SPECIES"))}
    want = set().union(*(MODEL_KEYS[model] for model in models.split()))
    if given != want:
        problems.append(f"the model settings of the API are {sorted(given)}, expected {sorted(want)}")
    volume = " --add-volume name=models,type=cloud-storage,bucket=proj-x-models,readonly=true "
    mount = " --add-volume-mount volume=models,mount-path=/models "
    counts = (api.count(volume), api.count(mount), api.count(" --clear-volumes --clear-volume-mounts "))
    if counts != ((1, 1, 0) if models else (0, 0, 1)):
        problems.append(f"the volume, the mount and the clear flags of the API: {counts}")
    memory = re.findall(r" --memory (\S+)", api)
    if memory != ["1Gi" if "species" in models else "512Mi"]:
        problems.append(f"the memory flags of the API: {memory}")
    return problems


OTHER = "2" * 40


def new_tag(summary, tags, start):
    """B-136: one tag, with the UTC time of the deploy, at the deployed commit. The summary shows it."""
    if len(tags) != 1:
        return [f"expected 1 release tag, got {tags}"]
    [(tag, sha)] = tags.items()
    problems = [] if sha == SHA else [f"the tag points to {sha}, not to the deployed commit"]
    now = datetime.now(timezone.utc)
    if not f"release-{start:%Y%m%d-%H%M%S}" <= tag <= f"release-{now:%Y%m%d-%H%M%S}" or not re.fullmatch(r"release-\d{8}-\d{6}", tag):
        problems.append(f"the name {tag} is not release- and the UTC time of the deploy")
    return problems + shown(summary, tag)


def shown(summary, tag):
    line = f"Release: {tag}, commit {SHA}, staging {WEB}"
    return [] if line in summary.splitlines() else [f"the summary does not have the line: {line}"]


def same(tags, want):
    """B-136: the tags on GitHub are exactly these."""
    return [] if tags == want else [f"the tags are {tags}, expected {want}"]


def release_cases():
    """B-136: the tag of the deployed version."""
    first, start = {}, datetime.now(timezone.utc)
    yield case("B-136: a deploy makes one release tag at the deployed commit", True,
               lambda c, s: check_full(c, s) + new_tag(s, first, start), tags=first)
    moved, start_moved = {}, datetime.now(timezone.utc)
    yield case("B-136: main gets a newer commit during the deploy: the tag points to the deployed commit", True,
               lambda c, s: check_full(c, s) + new_tag(s, moved, start_moved), tags=moved, main_later=OTHER)
    kept = {"release-20260101-000000": SHA, "release-20260102-000000": OTHER}
    yield case("B-136: a second deploy of the same commit keeps its tag and makes no new tag", True,
               lambda c, s: check_full(c, s) + shown(s, "release-20260101-000000")
               + same(kept, {"release-20260101-000000": SHA, "release-20260102-000000": OTHER}), tags=kept)
    late, old = {"release-20260102-000000": OTHER}, {"release_tag": "release-20260101-000000", "web_url": WEB}
    yield case("B-136: only the job release of an old run again: its tag sorts before the tag of the newer deploy", True,
               lambda c, s: no_cloud(c, s) + shown(s, "release-20260101-000000")
               + same(late, {"release-20260101-000000": SHA, "release-20260102-000000": OTHER}), tags=late, old_outputs=old)
    error = "::error title=Release tag request failed::GitHub refused to"
    taken = {"release-20260101-000000": OTHER}
    yield case("B-136: the name of the tag exists at another commit: an error, and the tag does not move", False,
               lambda c, s: no_summary(c, s) + same(taken, {"release-20260101-000000": OTHER}),
               messages=(f"{error} make the tag release-20260101-000000 for the deployed commit {SHA}.", "HTTP 422"),
               tags=taken, old_outputs=old)
    for part, request in (("git/matching-refs", "give the list of the release tags"),
                          ("git/refs", "make the tag release-20260101-000000")):
        none = {}
        yield case(f"B-136: GitHub refuses {part}: an error for Daniel and no tag", False,
                   lambda c, s, none=none: no_summary(c, s) + same(none, {}),
                   messages=(f"{error} {request} for the deployed commit {SHA}.", "HTTP 403"),
                   tags=none, gh_fail=part, old_outputs=old)


REGISTRY = "asia-southeast1-docker.pkg.dev/proj-x/pawkind"
DEPLOY_COMMANDS = (
    "uses actions/checkout", "uses google-github-actions/auth", "uses google-github-actions/setup-gcloud",
    "gcloud auth configure-docker", "docker build -f apps/web/Dockerfile", "docker build --build-context",
    f"docker push {REGISTRY}/web", f"docker push {REGISTRY}/api", "gcloud run jobs deploy pawkind-migrate",
    "gcloud run deploy pawkind-api", "gcloud run services describe pawkind-api", "gcloud run deploy pawkind-web",
    "gcloud run services describe pawkind-web",
)


def stopped_at(command):
    """The run stopped at this command, and it sent no request for a tag."""
    def check(calls, _):
        problems = [] if calls[-1].startswith(command) else [f"the last command is {calls[-1]}"]
        return problems + [c for c in calls if "/git/" in c]

    return check


def failed_deploys():
    """B-136: each command of the deploy fails one time, and one main page fails in the smoke check. No run makes a tag."""
    for command in DEPLOY_COMMANDS:
        yield case(f"B-136: a failure of: {command}: the job fails and makes no tag", False,
                   **no_release(stopped_at(command), fail=command))
    update = "gcloud run services update pawkind-api"
    yield case(f"B-136: the first deploy, a failure of: {update}: the job fails and makes no tag", False,
               **no_release(stopped_at(update), fail=update, first="1"))
    yield case("B-136: one main page fails in the smoke check: the job fails and makes no tag", False,
               **no_release(stopped_at("gcloud run services describe pawkind-web"), bad_page="/en/sponsors",
                            messages=(f"Smoke check failed: GET {WEB}/en/sponsors did not give a complete page",)))


def stops_at_an_error():
    """B-136: no job and no step continues after an error. The other cases stop at the first error, as GitHub does then."""
    parts = [(name, part) for name, j in flow["jobs"].items() for part in (j, *j["steps"])]
    wrong = [f"{name}: {part.get('name', '')}" for name, part in parts if part.get("continue-on-error", False) is not False]
    print(f"FAIL B-136: these parts continue after an error: {wrong}" if wrong else "ok   B-136: no part continues after an error")
    return not wrong


def access_rights():
    """B-136: only the job release can write to the repo, and it runs no action. Only the jobs deploy and purge (B-236,
    purge-steps.py) can log in to Google Cloud."""
    jobs = flow["jobs"]
    given = {"workflow": flow["permissions"], **{name: j.get("permissions") for name, j in jobs.items()}}
    want = {"workflow": {"contents": "read"}, "skip": None, "deploy": {"contents": "read", "id-token": "write"},
            "release": {"contents": "write"}, "purge": {"id-token": "write"}}
    good = given == want and not [s for s in jobs["release"]["steps"] if "uses" in s]
    print("ok   B-136: the access rights of each job" if good else f"FAIL B-136: the access rights of the jobs: {given}")
    return good


def case(name, want_ok, check, messages=(), **kwargs):
    with tempfile.TemporaryDirectory() as tmp:
        ok, calls, summary, printed = run_job(tmp, **kwargs)
    if os.environ.get("CALLS_DIR"):  # B-81: keep the mock deploy commands and the step output, for k4-secrets.sh.
        base = Path(os.environ["CALLS_DIR"], re.sub(r"\W+", "-", name)[:60])
        base.with_suffix(".log").write_text("\n".join(calls) + "\n")
        base.with_suffix(".out.log").write_text(printed + "\n")
    problems = [] if ok == want_ok else [f"job success {ok}, expected {want_ok}"]
    problems += check(calls, summary)
    problems += [f"the output does not have: {text}" for text in messages if text not in printed]
    print(f"{'FAIL' if problems else 'ok  '} {name}" + "".join(f"\n     {p}" for p in problems))
    return not problems


def no_cloud(calls, _):
    return [c for c in calls if c.split()[0] in ("docker", "gcloud", "uses")]


def no_service_deploy(calls, _):
    return [c for c in calls if c.startswith("gcloud run deploy")]


def no_push(calls, _):
    return [c for c in calls if c.startswith("docker push") or c.startswith("gcloud run")]


def no_summary(_, summary):
    return [f"the summary is not empty: {summary}"] if summary else []


def no_release(check, **kwargs):
    """B-136: the check of a run that deploys nothing or fails, and also: the run makes no tag and shows no release."""
    tags = {}
    return {"check": lambda c, s: check(c, s) + no_summary(c, s) + same(tags, {}), "tags": tags, **kwargs}


on = flow.get("on") or flow.get(True)
results = [
    # B-236: purge-steps.py tests the other trigger, the daily schedule.
    set(on) <= {"workflow_run", "schedule"} and on["workflow_run"] == {"workflows": ["CI"], "types": ["completed"]}
    and yaml.safe_load(Path(".github/workflows/ci.yml").read_text())["name"] == "CI"
    and flow["concurrency"]["cancel-in-progress"] is False,
    case("newest commit: build, push, migrate, deploy API, deploy web, smoke check", True, check_full),
    case("GEMINI_SECRET_EXISTS=true: the API and the worker get GEMINI_API_KEY from Secret Manager", True,
         lambda c, s: check_full(c, s, f"{DB_SECRET},{KEY_SECRET}"), gemini="true"),
    case("GEMINI_SECRET_EXISTS=yes (not true): no model key, the deploy does not fail", True, check_full, gemini="yes"),
    case("WEB_SERVER_PROOF_EXISTS=true: the API and the web app get WEB_SERVER_PROOF from Secret Manager", True,
         lambda c, s: check_full(c, s, f"{DB_SECRET},{PROOF_REF}", f"--set-secrets {PROOF_REF}"), proxy="true"),
    case("both: the API gets the database password, the model key and the web server proof", True,
         lambda c, s: check_full(c, s, f"{DB_SECRET},{KEY_SECRET},{PROOF_REF}", f"--set-secrets {PROOF_REF}"),
         gemini="true", proxy="true"),
    case("B-139: the API gets WEB_URL of the web app with its deploy", True, web_url_of_the_api),
    case("B-139: the first deploy (no web app yet): the API gets WEB_URL after the web deploy", True,
         lambda c, s: web_url_of_the_api(c, s, first=True), first="1"),
    *(case(f"B-166: the API gets the models in the bucket: {models or 'none'}", True,
           lambda c, s, models=models: models_of_the_api(c, s, models), models=models)
      for models in ("adoption species", "adoption", "species", "")),
    case("old commit (main is newer): no build, no deploy and no tag", True, **no_release(no_cloud, main_sha=OTHER)),
    case("gh cannot read main: the job fails with no deploy and no tag", False,
         **no_release(no_cloud, gh_fail="commits/main")),
    case("migration fails: the job fails, no service deploy and no tag", False,
         **no_release(no_service_deploy, migrate_exit="1")),
    case("smoke check fails: the job fails, no staging URL and no tag", False,
         **no_release(lambda c, s: [], web=CLOSED)),
    case("B-86: a private model file in the web image: the job fails, no push and no deploy", False, no_push,
         bad_image=f"asia-southeast1-docker.pkg.dev/proj-x/pawkind/web:{SHA}"),
    *release_cases(),
    *failed_deploys(),
    stops_at_an_error(),
    access_rights(),
]
print("ok   trigger: workflow_run of CI, completed, and no new run stops an active deploy" if results[0]
      else "FAIL trigger: not workflow_run of CI, completed, or a new run stops an active deploy")
sys.exit(0 if all(results) else 1)
