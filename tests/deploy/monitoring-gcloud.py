"""B-136: a fake gcloud for monitoring-test.py. It keeps the Google parts in the JSON file $FAKE_STATE.

It accepts only the commands and the flags below, which are in the reference of gcloud 596. It writes each command to
$FAKE_LOG. The command with the number $FAKE_FAIL fails with an error of two lines, which shows ids and an address.
"""

import json
import os
import re
import sys
from pathlib import Path

LIST = {"filter", "format"}
FLAGS = {
    "auth login": set(),
    "projects describe": {"format"},
    "run services describe": {"region", "format"},
    "services enable": set(),
    "billing budgets list": {"billing-account", "format"},
    "billing budgets update": {"display-name", "notifications-rule-monitoring-notification-channels"},
    "beta monitoring channels list": {*LIST, "project"},
    "beta monitoring channels create": {"type", "display-name", "channel-labels", "user-labels", "format"},
    "beta monitoring channels update": {"update-channel-labels"},
    "beta monitoring channels delete": set(),
    "monitoring uptime list-configs": LIST,
    "monitoring uptime create": {
        *("resource-type", "resource-labels", "protocol", "path", "validate-ssl", "matcher-type", "matcher-content"),
        *("period", "timeout", "regions", "user-labels", "format"),
    },
    "monitoring uptime describe": {"format"},
    "monitoring uptime delete": set(),
    "monitoring policies list": LIST,
    "monitoring policies create": {"policy-from-file"},
    "monitoring policies update": {"policy-from-file"},
    "monitoring policies delete": set(),
}

args = sys.argv[1:]
log = Path(os.environ["FAKE_LOG"])
number = len(log.read_text().splitlines()) + 1
command = next((c for c in FLAGS if args[: len(c.split())] == c.split()), None) or sys.exit(f"ERROR: no command {args}")
rest = args[len(command.split()) :]
flags = dict(a[2:].split("=", 1) for a in rest if a.startswith("--"))
names = [a for a in rest if not a.startswith("--")]
log.write_text(log.read_text() + " ".join([command, *names]) + "\n")
if unknown := set(flags) - FLAGS[command]:
    sys.exit(f"ERROR: (gcloud) unrecognized arguments: {unknown}")
project = flags.get("project", os.environ.get("CLOUDSDK_CORE_PROJECT"))
if project != "p-demo" and command not in ("auth login", "billing budgets list"):
    sys.exit("ERROR: (gcloud) a wrong project")
if command == "billing budgets list" and flags.get("billing-account") != "0A0A0A-0B0B0B-0C0C0C":
    sys.exit("ERROR: (gcloud) a wrong billing account")
if os.environ.get("FAKE_FAIL") == str(number):
    sys.exit("ERROR: (gcloud) User [daniel@example.org] cannot use [p-demo] or [0A0A0A-0B0B0B-0C0C0C]: denied\n- second line")

file = Path(os.environ["FAKE_STATE"])
state = json.loads(file.read_text())
kind = command.split()[-2]


def pairs(text):
    return dict(p.split("=", 1) for p in text.split(","))


def label(part):
    """The label of a part. A policy has it in its YAML text."""
    found = re.search(r"^userLabels: \{pawkind_monitoring: (\w+)\}$", part.get("policy", ""), re.M)
    return found[1] if found else pairs(part.get("user-labels", "none=")).get("pawkind_monitoring")


if command == "auth login":
    pass
elif flags.get("format") == "table(displayName,notificationsRule.monitoringNotificationChannels.list())":
    print("\n".join(["DISPLAY_NAME  CHANNELS", *(f"{b['title']}  {','.join(b['channels'])}" for b in state["budgets"].values())]))
elif flags.get("format") == "table(name,labels.email_address)":
    rows = (f"{name}  {pairs(c.get('channel-labels', 'none=')).get('email_address', '')}" for name, c in state[kind].items())
    print("\n".join(["NAME  EMAIL_ADDRESS", *rows]))
elif command == "projects describe":
    print("4242")
elif command == "run services describe":
    print(state["urls"][names[0]])
elif command == "billing budgets list":
    for name, budget in state["budgets"].items():
        print("|".join([name, ",".join(budget["projects"]), ",".join(budget["channels"])]))
elif command == "billing budgets update":
    budget = state["budgets"][names[0]]
    budget["title"] = flags.get("display-name", budget["title"])
    channels = flags["notifications-rule-monitoring-notification-channels"]
    budget["channels"] = [c for c in channels.split(",") if c]
elif command.split()[-1].startswith("list"):
    want = re.fullmatch(r'userLabels\.pawkind_monitoring="(\w+)"', flags["filter"])[1]
    print("\n".join(name for name, part in state[kind].items() if label(part) == want))
elif command.endswith("create"):
    state["last"] += 1
    path = {"channels": "notificationChannels", "uptime": "uptimeCheckConfigs", "policies": "alertPolicies"}[kind]
    name = f"projects/p-demo/{path}/{state['last']}"
    text = Path(flags["policy-from-file"]).read_text() if kind == "policies" else None
    state[kind][name] = {"policy": text} if text else {"title": "".join(names), **flags}
    print(name)
elif command == "monitoring uptime describe":
    print(pairs(state[kind][names[0]]["resource-labels"])["host"])
elif command == "monitoring policies update":
    state[kind][names[0]] = {"policy": Path(flags["policy-from-file"]).read_text()}
elif command == "beta monitoring channels update":
    state[kind][names[0]]["channel-labels"] = flags["update-channel-labels"]
elif command.endswith("delete"):
    # As in Google: a channel or a check that an alarm uses cannot go.
    used = [p for p in state["policies"].values() if names[0].split("/")[-1] in re.findall(r"\d+", p.get("policy", ""))]
    if kind != "policies" and used:
        sys.exit("ERROR: (gcloud) an alarm uses it")
    del state[kind][names[0]]
file.write_text(json.dumps(state))
