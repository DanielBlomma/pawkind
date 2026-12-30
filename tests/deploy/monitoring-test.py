"""B-136: infra/monitoring.sh with a fake gcloud (monitoring-gcloud.py). Run it from the repo root:

  python3 -I tests/deploy/monitoring-test.py

It tests the first setup, the second setup, a missing value, a failure of each command, the drill and the removal. It
also plays the time line of the alarm: one failed request, one region that fails, one slow start and a real failure.
"""

import copy
import json
import operator
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from itertools import product
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BILLING = "0A0A0A-0B0B0B-0C0C0C"
VALUES = {"PROJECT_ID": "p-demo", "BILLING_ACCOUNT": BILLING, "ALERT_EMAIL": "daniel@example.org"}
MINE = f"billingAccounts/{BILLING}/budgets/mine"
OTHER = "projects/p-demo/notificationChannels/7"
API, WEB = "https://pawkind-api-x.a.run.app", "https://pawkind-web-x.a.run.app"
# Google has parts and budgets that the script did not make. They must not change.
EMPTY = {
    "last": 100,
    "urls": {"pawkind-api": API, "pawkind-web": WEB},
    "budgets": {
        f"billingAccounts/{BILLING}/budgets/all": {"title": "All", "projects": [], "channels": [OTHER]},
        MINE: {"title": "PawKind staging", "projects": ["projects/4242"], "channels": []},
        f"billingAccounts/{BILLING}/budgets/two": {"title": "Two", "projects": ["projects/4242", "projects/9"], "channels": []},
    },
    "channels": {OTHER: {"title": "", "user-labels": "team=other"}},
    "uptime": {"projects/p-demo/uptimeCheckConfigs/8": {"title": "other"}},
    "policies": {"projects/p-demo/alertPolicies/9": {"policy": "displayName: other"}},
}
failures = []
# One fake gcloud for all the runs. With one file for each run, a parallel run can get "Text file busy".
BIN = tempfile.TemporaryDirectory()
(GCLOUD := Path(BIN.name) / "gcloud").write_text(f'#!/bin/sh\nexec "{sys.executable}" -I "{ROOT}/tests/deploy/monitoring-gcloud.py" "$@"\n')
GCLOUD.chmod(0o755)


def check(name, passed, detail=""):
    print(f"{'ok  ' if passed else 'FAIL'} {name}{'' if passed else f': {detail}'}")
    if not passed:
        failures.append(name)


def run(command, state, fail=None, **values):
    """Run one command. It gives the exit code, the output, the new state and the gcloud commands."""
    with tempfile.TemporaryDirectory() as folder:
        work = Path(folder)
        (work / "state").write_text(json.dumps(state))
        (work / "log").touch()
        (work / "tmp").mkdir()
        env = {**VALUES, **values, "FAKE_STATE": f"{work}/state", "FAKE_LOG": f"{work}/log", "FAKE_FAIL": str(fail)}
        env |= {"PATH": f"{BIN.name}:{os.environ['PATH']}", "TMPDIR": f"{work}/tmp"}
        done = subprocess.run(["bash", ROOT / "infra/monitoring.sh", *command.split()], env=env, capture_output=True, text=True)
        assert not list((work / "tmp").iterdir()), "the script left a temporary file"
        return done.returncode, done.stdout + done.stderr, json.loads((work / "state").read_text()), (work / "log").read_text().splitlines()


def good(command, state, **values):
    code, output, new, _ = run(command, state, **values)
    check(f"{command} passes", code == 0 and "FAIL" not in output, output)
    return new


def refused(name, text, command, state, **values):
    """The script stops with one clear line, which is the last one, and changes nothing."""
    code, output, new, _ = run(command, state, **values)
    last = output.splitlines()[-1]
    check(name, code == 1 and last.startswith("FAIL ") and output.count("FAIL") == 1 and text in last and new == state, output)


def added(state, kind):
    return {name: part for name, part in state[kind].items() if name not in EMPTY[kind]}


def policy(state, label):
    return next(p["policy"] for p in state["policies"].values() if f"pawkind_monitoring: {label}}}" in p["policy"])


# 1. The first setup.
first = good("setup", EMPTY)
channel, *more = added(first, "channels")
check("one e-mail channel to the address", not more and first["channels"][channel]["channel-labels"] == "email_address=daniel@example.org")
checks = {part["path"]: (name.split("/")[-1], part) for name, part in added(first, "uptime").items()}
check("one check of /health and one of /en", list(checks) == ["/health", "/en"], checks)
check("two alarms", len(added(first, "policies")) == 2)
for path, label, address in ("/health", "health", f"{API}/health"), ("/en", "browse", f"{WEB}/en"):
    number, part = checks[path]
    text = policy(first, label)
    check(f"the check of {path} uses HTTPS and its host", part["protocol"] == "https" and f"host={address.split('/')[2]}," in part["resource-labels"])
    check(f"the alarm of {path} watches its check and uses the channel", f'check_id="{number}"' in text and f'["{channel}"]' in text)
    parts = ["**What failed:**", f"**The address that failed:** {address}\n", "**Do this first:** Open the address", "subject: \"PawKind demo alarm:"]
    check(f"the alarm of {path} says what failed, where, and what to do first", all(p in text for p in parts), text)
card, story = '<a class="browse-link" data-visit="click" href="/en/campaigns/milo">', '<a class="story-play" href="/en/campaigns/milo">'
matcher = checks["/en"][1]["matcher-content"]
check("the browse check finds a campaign card, and not the fixed link of the story", bool(re.search(matcher, card)) and not re.search(matcher, story))
budget = {"title": "PawKind demo cost alarm (help: docs/deploy.md, step 14)", "projects": ["projects/4242"], "channels": [channel]}
check("the budget has a clear name and the channel", first["budgets"] == {**EMPTY["budgets"], MINE: budget} and len(budget["title"]) <= 60, first["budgets"])
check("the other parts do not change", all(EMPTY[k].items() <= first[k].items() for k in ("channels", "uptime", "policies")))

# 2. The second and the third setup make no duplicate. A new address replaces the old one.
check("setup again changes nothing", good("setup", good("setup", first)) == first)
moved = good("setup", first, ALERT_EMAIL="new@example.org")
first_moved = copy.deepcopy(first)
first_moved["channels"][channel]["channel-labels"] = "email_address=new@example.org"
check("setup with a new address changes only the address", moved == first_moved)

# 3. A value or a part that is missing or wrong. The script changes nothing.
for command, names in ("setup", VALUES), ("drill", ["PROJECT_ID"]), ("drill-stop", ["PROJECT_ID"]), ("remove", ["PROJECT_ID", "BILLING_ACCOUNT"]):
    for name in names:
        refused(f"{command} without {name}", f"{name} is not set", command, first, **{name: ""})
refused("no command", "give one command", "", first)
refused("a wrong command", "give one command", "stop", first)
refused("a drill before the setup", "Run setup first", "drill", EMPTY)
none, two = copy.deepcopy(EMPTY), copy.deepcopy(EMPTY)
del none["budgets"][MINE]
two["budgets"]["second"] = two["budgets"][MINE]
refused("no budget of the project", "Do step 3", "setup", none)
refused("two budgets of the project", "more than one budget", "setup", two)
url = {**copy.deepcopy(first), "urls": {"pawkind-api": "https://new.a.run.app", "pawkind-web": WEB}}
refused("the API has a new address", "Run remove, and then setup", "setup", url)
twice = copy.deepcopy(first)
twice["uptime"]["copy"] = checks["/en"][1]
refused("two checks with one label", "more than one", "setup", twice)

# 4. The drill: its own check fails, and the real checks, the alarms and the budget do not change.
drill = good("drill", first)
(name, drill_check), *more = [item for item in drill["uptime"].items() if item[0] not in first["uptime"]]
check("the drill checks an address of the API that does not exist", not more and drill_check["path"] == "/monitoring-drill")
text, real = policy(drill, "drill"), policy(first, "health")
check("the drill e-mail starts with DRILL and has the text of the real alarm", 'subject: "DRILL: ' in text and "**This is a drill.**" in text
      and all(line in text for line in real.split("content: |")[1].splitlines() if "/health" not in line), text)
condition = re.compile(r"aggregations:.*?alertStrategy", re.S)
check("the drill has the same alarm rule", condition.search(text)[0] == condition.search(real)[0])
check("the drill changes no other part", all(first[k].items() <= drill[k].items() for k in ("channels", "uptime", "policies", "budgets")))
check("a second drill makes no duplicate", good("drill", drill) == drill)
check("drill-stop removes only the drill", good("drill-stop", drill) == {**first, "last": drill["last"]})

# 5. The removal, also during a drill. The budget and the parts of other persons stay.
clean = {**EMPTY, "last": drill["last"], "budgets": {**EMPTY["budgets"], MINE: {**budget, "channels": []}}}
gone = good("remove", drill)
check("remove deletes all the parts and disconnects the budget", gone == clean, gone)
check("a second remove changes nothing", good("remove", gone) == gone)
check("remove also deletes duplicates", good("remove", twice)["uptime"] == EMPTY["uptime"])
shared = copy.deepcopy(EMPTY)
shared["budgets"][MINE]["channels"] = [OTHER]
shared_setup = good("setup", shared)
check("setup keeps the other channel of the budget", shared_setup["budgets"][MINE]["channels"] == [OTHER, channel])
# Google can write the number of the project in the name of the channel.
shared_setup["budgets"][MINE]["channels"][1] = channel.replace("p-demo", "4242")
check("setup knows the channel with the project number", good("setup", shared_setup)["budgets"][MINE]["channels"] == [OTHER, channel])
check("remove keeps the other channel of the budget", good("remove", shared_setup)["budgets"][MINE]["channels"] == [OTHER])
# A channel of a different project with the same last part is not the channel of the script.
foreign, every = channel.replace("p-demo", "p-other"), f"billingAccounts/{BILLING}/budgets/all"
shared["budgets"][MINE]["channels"] = shared["budgets"][every]["channels"] = [foreign]
foreign_setup = good("setup", shared)
check("setup adds the channel next to a channel of a different project", foreign_setup["budgets"][MINE]["channels"] == [foreign, channel])
check("remove keeps the channel of a different project", good("remove", foreign_setup)["budgets"] == {
    **shared["budgets"], MINE: {**budget, "channels": [foreign]}})


# 6. Each gcloud command fails one time. The script stops there, with one line and without private values.
def fails(case):
    command, state, number = case
    code, output, _, commands = run(command, state, fail=number)
    last = output.splitlines()[-1]
    clear = last.startswith("FAIL could not ") and last.endswith("denied") and output.count("FAIL") == 1
    private = [v for v in (*VALUES.values(), "second line") if v in output]
    return code == 1 and clear and not private and len(commands) == number, f"{command} {number}: {output}"


for title, command, state in (
    ("the first setup", "setup", EMPTY), ("the second setup", "setup", first), ("the drill", "drill", first),
    ("drill-stop", "drill-stop", drill), ("remove", "remove", drill),
):
    cases = [(command, state, n + 1) for n in range(len(run(command, state)[3]))]
    with ThreadPoolExecutor(8) as pool:
        wrong = [detail for passed, detail in pool.map(fails, cases) if not passed]
    check(f"{title}: a failure of each of the {len(cases)} commands gives one clear line", cases and not wrong, "\n".join(wrong))
half = run("setup", EMPTY, fail=10)[2]
check("a setup after a failed setup completes the parts", {k: len(v) for k, v in good("setup", half).items() if k != "last"}
      == {k: len(v) for k, v in first.items() if k != "last"})


# 7. The time line of the alarm rule, for each sequence of the 3 regions.
def seconds(field):
    return int(re.search(rf"{field}: (\d+)", real)[1])


# Each alarm counts the regions with a failure and compares the number with the threshold. The time line uses this rule.
RULE = {"crossSeriesReducer": "REDUCE_COUNT_FALSE", "comparison": "COMPARISON_GT", "thresholdValue": "1"}
for title, rule_text in ("health", real), ("browse", policy(first, "browse")), ("drill", text):
    found = {key: re.findall(rf"\b{key}: (\S+)", rule_text) for key in RULE}
    check(f"the {title} alarm starts when more than 1 region fails", found == {k: [v] for k, v in RULE.items()}, found)
    check(f"the {title} alarm has the rule of the time line", condition.search(rule_text)[0] == condition.search(real)[0])
COMPARE = {"COMPARISON_GT": operator.gt, "COMPARISON_LT": operator.lt}[re.search(r"comparison: (\w+)", real)[1]]
PERIOD, WINDOW = int(checks["/health"][1]["period"]) * 60, seconds("alignmentPeriod")


def alarm(starts, bad, end=9999, late=0):
    """The time of the alarm, or None. A region sends a request each PERIOD. bad(region, time) is a failed request.

    After the time end, no result comes. Each second result comes late.
    """
    since = None
    for now in range(0, 1800, 30):
        results = [[t + late * (n % 2) for n, t in enumerate(range(s - PERIOD, now + 1, PERIOD)) if t < end] for s in starts]
        newest = [max((t for t in row if now - WINDOW < t <= now), default=None) for row in results]
        failed = sum(t is not None and bad(r, t) for r, t in enumerate(newest))
        since = (now if since is None else since) if COMPARE(failed, seconds("thresholdValue")) else None
        if since is not None and now - since >= seconds("duration"):
            return now
    return None


orders = list(product(range(0, PERIOD, 60), repeat=3))
check("one failed request sends no alarm", not any(alarm(o, lambda r, t, o=o: r == 0 and t == o[0]) for o in orders))
check("one region that always fails sends no alarm", not any(alarm(o, lambda r, t: r == 0) for o in orders))
check("one slow start of 60 seconds sends no alarm, also when all the regions fail",
      not any(alarm(o, lambda r, t, b=b: b <= t < b + 60) for o in orders for b in (0, 90, 240)))
check("one slow start sends no alarm, also when the later results are absent",
      not any(alarm(o, lambda r, t: 0 <= t < 60, end=60) for o in orders))
times = [alarm(o, lambda r, t: t >= 0) for o in orders]
times += [alarm(o, lambda r, t: t >= 0, late=30) for o in orders]
check("a real failure starts the alarm in 6 to 11 minutes, also when results come 30 seconds late", None not in times and 360 <= min(times) and max(times) <= 660, times)
print(f"     a real failure starts the alarm after {min(times)} to {max(times)} seconds")
sys.exit(f"{len(failures)} checks failed" if failures else 0)
