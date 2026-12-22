"""B-72 criterion 5 (final test, round 2): the event engine of the API checks the campaign, keeps
no event of a text that is not a published slug, and its SQL log at INFO has no value."""

import logging
import uuid
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import URL, Engine

from app.events import record
from tests.api.visits import SALT, all_text, rows, visit

EMAIL = "jane.doe@example.org"  # An invented address (RFC 2606 domain), not a real person.


@pytest.fixture
def real_event_engine(migrated_db: URL, monkeypatch: pytest.MonkeyPatch) -> Iterator[None]:
    """The engine that the API makes, on the database of the test."""
    monkeypatch.setenv("DATABASE_URL", migrated_db.render_as_string(False))
    monkeypatch.setenv("EVENT_IP_SALT", SALT)
    record.event_engine.cache_clear()
    yield
    record.event_engine().dispose()
    record.event_engine.cache_clear()


@pytest.mark.parametrize("kind", ["click", "share"])
def test_a_rejected_event_keeps_no_row_and_no_value_in_the_sql_log(
    client: TestClient,
    engine: Engine,
    real_event_engine: None,
    caplog: pytest.LogCaptureFixture,
    kind: str,
) -> None:
    caplog.set_level(logging.INFO, logger="sqlalchemy.engine")
    body = {"kind": kind, "campaign_id": EMAIL}
    client.post("/events", json=body, headers=visit(uuid.uuid4()))

    log = "\n".join(r.getMessage() for r in caplog.records)
    assert "FROM campaigns" in log  # The campaign query ran on the engine of the API.
    assert EMAIL not in log
    assert rows(engine) == []
    assert EMAIL not in all_text(engine)
