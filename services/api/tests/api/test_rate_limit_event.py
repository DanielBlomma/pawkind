"""SR-03: too many visit events from one client get 429, and no event is stored."""

import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.limits import WEB_SERVER, end_the_windows, from_web, refused, set_limit
from tests.api.visits import event, rows, visit


def test_an_event_above_the_limit_gets_429_and_stores_nothing(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "event", 2)
    tab = visit(uuid.uuid4())
    assert [event(client, tab).status_code for _ in range(2)] == [204, 204]

    assert refused(event(client, tab))
    assert len(rows(events)) == 2


def test_a_second_client_gets_its_events_stored_when_the_first_is_at_its_limit(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "event", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    first = visit(uuid.uuid4()) | from_web("203.0.113.7")
    second_tab = uuid.uuid4()
    second = visit(second_tab) | from_web("198.51.100.9")

    # The statuses first, so that a failed assertion does not show the shared value.
    result = [event(client, headers).status_code for headers in (first, first, second)]
    assert result == [204, 429, 204]
    assert [e.session_id for e in rows(events)].count(second_tab) == 1
    assert len(rows(events)) == 2


def test_the_count_starts_again_after_the_window(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "event", 1)
    tab = visit(uuid.uuid4())
    assert event(client, tab).status_code == 204
    assert refused(event(client, tab))

    end_the_windows(events)
    assert event(client, tab).status_code == 204
    assert len(rows(events)) == 2
