"""docs/event-log.md and docs/task-scripts.md tell when the purge deletes the old visit events (B-247).

Each expected sentence uses the numbers of the code: RETENTION in purge.py, and the daily run of deploy.yml.
tests/deploy/purge-steps.py proves the steps of the daily job.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_event_retention.py
"""

from __future__ import annotations

import re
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

OLDER_THAN = {
    EVENT_LOG: [
        f"When the purge runs, it deletes each event, with its hash, that is older than {DAYS} days. "
        "The age of an event starts at created_at.",
    ],
    TASK_SCRIPTS: [
        f"An automatic daily run of the purge deletes the event after it is {DAYS} days old.",
        f"The next run that works deletes each event that is then more than {DAYS} days old.",
    ],
}
RUNS = {
    EVENT_LOG: [
        "On staging, the purge runs at these times: One time each day, by the schedule of the job purge in "
        ".github/workflows/deploy.yml (The daily purge). In each deploy, after the migration and the demo data "
        "(services/api/migrate-and-seed.sh).",
        f"Thus an event can stay for more than {DAYS} days, until the next purge run. With the daily run, the purge "
        f"normally deletes it not later than {LATEST} days after the event. If a run is late or fails, the event can "
        f"stay longer. The next run that works deletes each event that is then older than {DAYS} days.",
    ],
    TASK_SCRIPTS: [
        f"This is normally not later than {LATEST} days after the event. If a daily run is late or fails, the event "
        f"can stay longer. The next run that works deletes each event that is then more than {DAYS} days old.",
        "Each deploy also runs the purge, after the migration and the demo data.",
    ],
}
# The text before B-247. Each of the two sentences is wrong, because an event stays until the next purge run.
OLD_TEXT = [
    "The API deletes each event and its hash 30 days after created_at.",
    "The API deletes each event 30 days after the event (uv run python -m app.events.purge, also after each deploy).",
]


def text(tokens: list[Token]) -> str:
    """The text that a reader sees, with one space between the words and the blocks."""
    blocks = [token.children or [] for token in tokens]
    breaks = ("softbreak", "hardbreak")
    return " ".join(
        " ".join("".join(" " if part.type in breaks else part.content for part in block).split())
        for block in blocks
        if block
    )


def says_exactly(words: str) -> list[str]:
    """Each sentence that says that the deletion of an event comes a fixed number of days after the event."""
    needs = [r"\bevents?\b", r"\b(delet|remov)", rf"\b{DAYS} days after\b|\bexactly {DAYS} days\b"]
    return [
        sentence
        for sentence in re.split(r"(?<=\.)\s", words)
        if all(re.search(need, sentence, re.IGNORECASE) for need in needs)
    ]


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
def test_k1_the_purge_deletes_the_older_events_when_it_runs(path: Path) -> None:
    words = text(retention(path))
    assert [sentence for sentence in OLDER_THAN[path] if sentence not in words] == []


@pytest.mark.parametrize("path", [EVENT_LOG, TASK_SCRIPTS], ids=lambda path: path.name)
def test_k2_the_runs_of_the_purge_and_the_stay_between_them(path: Path) -> None:
    words = text(retention(path))
    assert [sentence for sentence in RUNS[path] if sentence not in words] == []


def test_k2_the_deploy_runs_the_purge_after_the_migration_and_the_demo_data() -> None:
    commands = [line for line in SEED_SCRIPT.splitlines() if line and not line.startswith("#")]
    assert commands == ["set -eu", "alembic upgrade head", "python -m app.seed", MODULE]
    runs = [step.get("run", "") for step in FLOW["jobs"]["deploy"]["steps"]]
    migrate = [run for run in runs if "--command /app/migrate-and-seed.sh" in run]
    assert len(migrate) == 1 and "--execute-now --wait" in migrate[0]


def test_k2_the_schedule_starts_the_purge_one_time_each_day() -> None:
    # PyYAML reads the key "on" as True.
    [schedule] = FLOW[True]["schedule"]
    assert re.fullmatch(r"\d+ \d+ \* \* \*", schedule["cron"])
    assert FLOW["jobs"]["purge"]["if"] == "github.event_name == 'schedule'"


def test_the_two_documents_give_the_same_manual_command() -> None:
    [block] = [token.content for token in retention(EVENT_LOG) if token.type == "fence"]
    assert block == f"uv run {MODULE}\n"
    assert f"A person can also run it by hand (uv run {MODULE} in services/api)." in text(retention(TASK_SCRIPTS))


@pytest.mark.parametrize("path", [EVENT_LOG, TASK_SCRIPTS], ids=lambda path: path.name)
def test_no_sentence_says_that_the_deletion_comes_exactly_30_days_after_the_event(path: Path) -> None:
    assert [says_exactly(old) for old in OLD_TEXT] == [[old] for old in OLD_TEXT]
    blocks = [text([token]) for token in parse(path) if token.type == "inline"]
    assert [sentence for block in blocks for sentence in says_exactly(block)] == []


def test_the_links_to_the_retention_and_to_the_daily_purge_work() -> None:
    for document, link in [(SOURCES, "event-log.md#retention-30-days"), (EVENT_LOG, "deploy.md#the-daily-purge")]:
        assert link in links(parse(document))
        assert check_link(document, link) is None
