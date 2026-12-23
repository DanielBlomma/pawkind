"""B-116 K1 (tester): the real "event" limit gives the same 429 as the other B-33 limits."""

import hashlib
import uuid
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, update

from app import rate_limit
from app.db.models import RateLimitCount
from tests.api.limits import set_limit
from tests.api.test_b115t_limit import HOUR, donate, expiry, now, refused_in_time
from tests.api.visits import event, rows, visit


def window_ends_in(engine: Engine, minutes: int, name: str = "event") -> None:
    """The stored window of this limit for the test client ends in this number of minutes."""
    bucket = hashlib.sha256(f"{name}\ntestclient".encode()).hexdigest()
    end = func.clock_timestamp() + timedelta(minutes=minutes)
    with engine.begin() as connection:
        connection.execute(
            update(RateLimitCount).where(RateLimitCount.bucket == bucket).values(expires_at=end)
        )


def test_the_real_limit_is_600_in_one_hour_and_the_601st_event_gets_429(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(rate_limit, "FACTOR", 1)
    tab = visit(uuid.uuid4())
    start = now(events)
    first = event(client, tab).status_code
    end = now(events)
    statuses = [first] + [event(client, tab).status_code for _ in range(599)]
    assert statuses == [204] * 600
    assert start + HOUR <= expiry(events, "event") <= end + HOUR
    assert len(rows(events)) == 600

    refused_in_time(events, "event", lambda: event(client, tab))
    assert len(rows(events)) == 600


def test_a_full_count_with_five_minutes_left_gives_that_wait(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "event", 1, seconds=3600)
    tab = visit(uuid.uuid4())
    assert event(client, tab).status_code == 204
    window_ends_in(events, 5)

    refused = refused_in_time(events, "event", lambda: event(client, tab))
    assert 290 < int(refused.headers["Retry-After"]) <= 300
    assert len(rows(events)) == 1


def test_the_429_of_an_event_is_the_429_of_a_donation(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "event", 1)
    set_limit(monkeypatch, "donation", 1)
    tab = visit(uuid.uuid4())
    assert (event(client, tab).status_code, donate(client).status_code) == (204, 201)
    before = len(rows(events))

    ours = refused_in_time(events, "event", lambda: event(client, tab))
    theirs = refused_in_time(events, "donation", lambda: donate(client))
    assert (ours.status_code, ours.json()) == (theirs.status_code, theirs.json())
    assert ours.headers.keys() == theirs.headers.keys()
    assert ours.headers["content-type"] == theirs.headers["content-type"]
    assert len(rows(events)) == before


def test_a_new_tab_of_the_same_full_address_also_gets_429(
    client: TestClient, events: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "event", 2)
    first, second = visit(uuid.uuid4()), visit(uuid.uuid4())
    statuses = [event(client, first).status_code, event(client, first, "share").status_code]
    assert statuses == [204, 204]

    refused_in_time(events, "event", lambda: event(client, second))
    refused_in_time(events, "event", lambda: event(client, second, "share"))
    assert len(rows(events)) == 2
