"""docs/event-log.md and docs/task-scripts.md tell when the purge deletes the old visit events (B-247).

The tests compare all of the visible text about the retention, so that no hidden or added sentence can change its
meaning. The numbers come from the code: RETENTION in purge.py, and the daily run of deploy.yml.
tests/deploy/purge-steps.py proves the steps of the daily job.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_event_retention.py
"""

from __future__ import annotations

import re
import shlex
from pathlib import Path

import pytest
import yaml
from check_submission import check_link, item_rows, links, parse
from markdown_it.token import Token

ROOT = Path(__file__).resolve().parents[2]
EVENT_LOG, TASK_SCRIPTS = ROOT / "docs/event-log.md", ROOT / "docs/task-scripts.md"
SOURCES = ROOT / "docs/writeup-sources.md"
PURGE = (ROOT / "services/api/app/events/purge.py").read_text(encoding="utf-8")
SEED_SCRIPT = (ROOT / "services/api/migrate-and-seed.sh").read_text(encoding="utf-8")
FLOW = yaml.safe_load((ROOT / ".github/workflows/deploy.yml").read_text(encoding="utf-8"))
MODULE = "python -m app.events.purge"

DAYS = int(re.findall(r"^RETENTION = timedelta\(days=(\d+)\)$", PURGE, re.MULTILINE)[0])
# The daily run comes not later than one day after the event is DAYS old.
LATEST = DAYS + 1

# The parts of the text in the sequence of each document. K1: the purge deletes the older events when it runs.
# K2: the runs of the purge, and the stay of an event until the next run.
EXPECTED = {
    EVENT_LOG: [
        f"When the purge runs, it deletes each event, with its hash, that is older than {DAYS} days. "
        "The age of an event starts at created_at.",
        "On staging, the purge runs at these times: One time each day, by the schedule of the job purge in "
        ".github/workflows/deploy.yml (The daily purge). In each deploy, after the migration and the demo data "
        "(services/api/migrate-and-seed.sh).",
        "A person can also run the purge by hand, with this command in services/api. "
        f"It uses the database of DATABASE_URL: uv run {MODULE}",
        f"Thus an event can stay for more than {DAYS} days, until the next purge run. With the daily run, the purge "
        f"normally deletes it not later than {LATEST} days after the event. If a run is late or fails, the event can "
        f"stay longer. The next run that works deletes each event that is then older than {DAYS} days.",
        f"The retention of {DAYS} days is a decision of the orchestrator. Daniel can change it.",
    ],
    TASK_SCRIPTS: [
        f"An automatic daily run of the purge deletes the event after it is {DAYS} days old.",
        f"This is normally not later than {LATEST} days after the event. If a daily run is late or fails, the event "
        f"can stay longer. The next run that works deletes each event that is then more than {DAYS} days old.",
        "Each deploy also runs the purge, after the migration and the demo data.",
        f"A person can also run it by hand (uv run {MODULE} in services/api).",
    ],
}


def text(tokens: list[Token]) -> str:
    """The text that a reader sees, with one space between the words and the blocks. HTML has no place here."""
    parts: list[str] = []
    for token in tokens:
        assert token.type != "html_block", token.content
        parts.append(token.content if token.type in ("fence", "code_block") else " ")
        for part in token.children or []:
            assert part.type != "html_inline", part.content
            parts.append(" " if part.type in ("softbreak", "hardbreak") else part.content)
    return " ".join("".join(parts).split())


def retention(path: Path) -> list[Token]:
    """The section "Retention" of the event log, or the cell "Retention time" of the row of the event log."""
    tokens = parse(path)
    if path == TASK_SCRIPTS:
        rows = item_rows(tokens, ["Data", "Why", "Storage location", "Who can access", "Retention time"])
        [cell] = [row[-1] for row in rows if "visit_events" in row[2].content]
        return [cell]
    starts = [index for index, token in enumerate(tokens) if token.type == "heading_open"]
    [start] = [index for index in starts if tokens[index + 1].content == f"Retention: {DAYS} days"]
    return tokens[start + 3 : min(index for index in starts if index > start)]


@pytest.mark.parametrize("path", [EVENT_LOG, TASK_SCRIPTS], ids=lambda path: path.name)
def test_k1_k2_the_complete_text_about_the_retention(path: Path) -> None:
    assert text(retention(path)) == " ".join(EXPECTED[path])


def test_k2_the_deploy_runs_the_purge_after_the_migration_and_the_demo_data() -> None:
    commands = [line for line in SEED_SCRIPT.splitlines() if line and not line.startswith("#")]
    assert commands == ["set -eu", "alembic upgrade head", "python -m app.seed", MODULE]


def test_k2_each_deploy_of_the_api_first_runs_the_migration_script() -> None:
    steps = FLOW["jobs"]["deploy"]["steps"]
    [migrate] = [step for step in steps if "gcloud run jobs deploy pawkind-migrate" in step.get("run", "")]
    [api] = [step for step in steps if "gcloud run deploy pawkind-api" in step.get("run", "")]
    command = shlex.split(migrate["run"])
    assert command[:5] == ["gcloud", "run", "jobs", "deploy", "pawkind-migrate"]
    assert command[command.index("--command") + 1] == "/app/migrate-and-seed.sh"
    assert {"--execute-now", "--wait"} <= set(command)
    assert migrate["if"] == api["if"] == "steps.newest.outputs.deploy == 'true'"
    assert "continue-on-error" not in migrate
    assert steps.index(migrate) < steps.index(api)


def test_k2_the_schedule_starts_the_purge_one_time_each_day() -> None:
    # PyYAML reads the key "on" as True.
    [schedule] = FLOW[True]["schedule"]
    assert re.fullmatch(r"\d+ \d+ \* \* \*", schedule["cron"])
    assert FLOW["jobs"]["purge"]["if"] == "github.event_name == 'schedule'"


def test_the_links_to_the_retention_and_to_the_daily_purge_work() -> None:
    for document, link in [(SOURCES, "event-log.md#retention-30-days"), (EVENT_LOG, "deploy.md#the-daily-purge")]:
        assert link in links(parse(document))
        assert check_link(document, link) is None
