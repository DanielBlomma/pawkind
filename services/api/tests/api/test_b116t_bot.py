"""B-116 K3 (tester): the bot check of the queue scores only the newest 10,000 events, and a flag
never blocks, deletes or changes an event or a donation (#2731)."""

import uuid
from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, event, text

from tests.api.bots import START, bot_session
from tests.api.moderation import moderator_of
from tests.api.test_bot_queue import flagged
from tests.api.visits import all_text, donate, rows, visit
from tests.api.visits import event as post_event

# The bot of bot_session: 30 clicks, one each 1.5 s from START.
LAST_BOT = START + timedelta(seconds=1.5 * 29)
NEWER = """INSERT INTO visit_events (id, session_id, kind, campaign, ua_class, created_at)
SELECT gen_random_uuid(), gen_random_uuid(), 'click', 'milo-vaccines', 'browser',
       CAST(:start AS timestamptz) + make_interval(secs => 100 + g)
FROM generate_series(1, :n) AS g"""


def add_newer(engine: Engine, n: int) -> None:
    """N newer events, each one click of a new browser tab, after the last bot event."""
    with engine.begin() as connection:
        connection.execute(text(NEWER), {"start": START, "n": n})


def queue_and_sql(client: TestClient, engine: Engine) -> tuple[list[dict[str, Any]], list[Any]]:
    """The flagged sessions, and the statement and values of each SQL read of visit_events."""
    sent: list[Any] = []

    def keep(*args: Any) -> None:
        if "FROM visit_events" in args[2]:
            sent.append((args[2], args[3]))

    event.listen(engine, "before_cursor_execute", keep)
    try:
        return flagged(client, engine), sent
    finally:
        event.remove(engine, "before_cursor_execute", keep)


def bot_item(items: list[dict[str, Any]], bot: uuid.UUID) -> list[tuple[Any, ...]]:
    found = [item for item in items if item["session"] == bot.hex[:8]]
    return [(i["events"], i["first_at"], i["last_at"]) for i in found]


@pytest.mark.parametrize(
    ("newer", "expected"),
    [
        (9_970, [(30, START, LAST_BOT)]),
        (9_971, [(29, START + timedelta(seconds=1.5), LAST_BOT)]),
        (10_000, []),
    ],
    ids=["all 30 bot events fit", "the oldest bot event is cut", "no bot event fits"],
)
def test_the_queue_scores_only_the_newest_10000_events(
    client: TestClient, engine: Engine, newer: int, expected: list[tuple[Any, ...]]
) -> None:
    bot = bot_session(engine)
    add_newer(engine, newer)

    items, sent = queue_and_sql(client, engine)

    iso = [
        (n, a.isoformat().replace("+00:00", "Z"), b.isoformat().replace("+00:00", "Z"))
        for n, a, b in expected
    ]
    assert bot_item(items, bot) == iso
    [(statement, values)] = sent
    assert "ORDER BY visit_events.created_at DESC, visit_events.id DESC" in statement
    assert "LIMIT" in statement
    assert list(values.values()) == [10_000]


def test_a_flag_changes_no_event_and_the_session_still_posts_and_donates(
    client: TestClient, events: Engine
) -> None:
    bot = bot_session(events)
    moderator = moderator_of(client, events)
    before = all_text(events)
    for _ in range(2):
        queue = moderator.get("/moderation/queue").json()["flagged_sessions"]
        assert [item["session"] for item in queue] == [bot.hex[:8]]
    assert all_text(events) == before

    headers = visit(bot)
    assert post_event(client, headers).status_code == 204
    assert donate(client, headers).status_code == 201
    mine = [row for row in rows(events) if row.session_id == bot]
    assert [row.kind for row in mine][-2:] == ["click", "donation"]
    assert len(mine) == 32
