"""SR-03: the bot check of the moderator queue reads only the newest BOT_EVENTS events in SQL."""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, event

from app.bot import sessions
from tests.api.bots import bot_session
from tests.api.test_bot_queue import flagged


def test_the_queue_scores_only_the_newest_events_and_postgresql_gets_the_limit(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    # raising=False, so that the test also runs against the code before SR-03.
    monkeypatch.setattr(sessions, "BOT_EVENTS", 30, raising=False)
    bot_session(engine)
    newer = bot_session(engine, start=600)
    sent: list[tuple[str, Any]] = []

    def keep(*args: Any) -> None:
        statement, parameters = args[2], args[3]
        if "FROM visit_events" in statement:
            sent.append((statement, parameters))

    event.listen(engine, "before_cursor_execute", keep)
    try:
        items = flagged(client, engine)
    finally:
        event.remove(engine, "before_cursor_execute", keep)

    assert [(item["session"], item["events"]) for item in items] == [(newer.hex[:8], 30)]
    [(statement, parameters)] = sent
    assert "DESC" in statement and "LIMIT" in statement
    assert list(parameters.values()) == [30]
