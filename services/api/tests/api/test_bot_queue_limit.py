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
    sent: list[str] = []

    def keep(*args: Any) -> None:
        statement = args[2]
        if "FROM visit_events" in statement:
            sent.append(statement)

    event.listen(engine, "before_cursor_execute", keep)
    try:
        items = flagged(client, engine)
    finally:
        event.remove(engine, "before_cursor_execute", keep)

    assert [(item["session"], item["events"]) for item in items] == [(newer.hex[:8], 30)]
    assert len(sent) == 1 and "LIMIT" in sent[0] and "DESC" in sent[0]
