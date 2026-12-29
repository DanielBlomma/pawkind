"""B-136: the shell blocks of docs/deploy.md, step 14, work as written. Run it from the repo root:

  python3 -I tests/deploy/monitoring-docs-test.py

It runs each block in the sequence of the guide, in one Bash session, with the fake gcloud of monitoring-gcloud.py. It
changes only the three example values, as the guide tells Daniel to do.
"""

import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BILLING = "0A0A0A-0B0B0B-0C0C0C"
BUDGET, OTHER = f"billingAccounts/{BILLING}/budgets/mine", "projects/p-demo/notificationChannels/7"
VALUES = {"PROJECT_ID": "p-demo", "BILLING_ACCOUNT": BILLING, "ALERT_EMAIL": "new@example.org"}
START = {
    "last": 100,
    "urls": {"pawkind-api": "https://api-x.a.run.app", "pawkind-web": "https://web-x.a.run.app"},
    "budgets": {BUDGET: {"title": "PawKind staging", "projects": ["projects/4242"], "channels": [OTHER]}},
    "channels": {OTHER: {"user-labels": "team=other", "channel-labels": "email_address=other@example.org"}},
    "uptime": {},
    "policies": {},
}
guide = (ROOT / "docs/deploy.md").read_text().split("\n## 14. ")
if len(guide) != 2:
    sys.exit("FAIL docs/deploy.md has no step 14")
blocks = [re.sub(r"^   ", "", b, flags=re.M) for b in re.findall(r"^ *```sh\n(.*?)^ *```$", guide[1].split("\n## ")[0], re.M | re.S)]
for name, value in VALUES.items():
    blocks[0], count = re.subn(rf"^export {name}=\S+", f"export {name}={value}", blocks[0], flags=re.M)
    if count != 1:
        sys.exit(f"FAIL the first block does not set {name}")
# The blocks of the guide: the values, setup, the drill, the budget, the channel and the removal.
if len(blocks) != 6:
    sys.exit(f"FAIL step 14 has {len(blocks)} shell blocks, expected 6")
drill, stop = blocks[2].splitlines()
steps = [blocks[0], blocks[1], drill, stop, *blocks[3:]]

with tempfile.TemporaryDirectory() as folder:
    work = Path(folder)
    (work / "state").write_text(json.dumps(START))
    (work / "log").touch()
    (work / "gcloud").write_text(f'#!/bin/sh\nexec "{sys.executable}" -I "{ROOT}/tests/deploy/monitoring-gcloud.py" "$@"\n')
    (work / "gcloud").chmod(0o755)
    # The session stops at the first command that fails.
    session = "set -e\n" + "".join(f"{step}\ncp {work}/state {work}/state{n}\necho '=== {n}'\n" for n, step in enumerate(steps))
    env = {"PATH": f"{work}:{os.environ['PATH']}", "FAKE_STATE": f"{work}/state", "FAKE_LOG": f"{work}/log"}
    done = subprocess.run(["bash", "-c", session], cwd=ROOT, env=env, capture_output=True, text=True)
    print(done.stdout + done.stderr)
    if done.returncode != 0:
        sys.exit("FAIL a command of step 14 failed")
    outputs = re.split(r"=== \d+\n", done.stdout)
    states = [json.loads((work / f"state{n}").read_text()) for n in range(len(steps))]

_, setup, drilled, stopped, *_, removed = states
[channel] = [name for name in setup["channels"] if name != OTHER]
name = "PawKind demo cost alarm (help: docs/deploy.md, step 14)"
clean = {**START, "last": removed["last"], "budgets": {BUDGET: {**START["budgets"][BUDGET], "title": name}}}
checks = {
    "setup: the last line is as the guide says": outputs[1].splitlines()[-1] == "ok   setup done",
    "setup: 1 channel, 2 checks and 2 alarms": [len(setup[k]) for k in ("channels", "uptime", "policies")] == [2, 2, 2],
    "drill: 1 check and 1 alarm more": [len(drilled[k]) for k in ("channels", "uptime", "policies")] == [2, 3, 3],
    "drill-stop: the state after setup": stopped == {**setup, "last": stopped["last"]},
    "14d: the line of the budget has its name and the channel": f"{name}  {OTHER},{channel}" in outputs[4].splitlines(),
    "14d: the line of the channel has the address": f"{channel}  {VALUES['ALERT_EMAIL']}" in outputs[5].splitlines(),
    "remove: the budget and its other channel stay, and all else is gone": removed == clean,
}
for title, passed in checks.items():
    print(f"{'ok  ' if passed else 'FAIL'} {title}")
sys.exit(0 if all(checks.values()) else 1)
