"""B-115 K1 (tester): the real "sponsorship" limit gives the same 429 as the other B-33 limits."""

import hashlib
import math
import re
import uuid
from collections.abc import Callable
from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, func, select

from app import rate_limit
from app.db.models import RateLimitCount
from tests.api.limits import set_limit
from tests.api.sponsorships import TWO, records, sponsor

HOUR = timedelta(seconds=3600)


def now(engine: Engine) -> datetime:
    """The time of the database."""
    with engine.connect() as connection:
        value: datetime | None = connection.scalar(select(func.clock_timestamp()))
    assert value is not None
    return value


def expiry(engine: Engine, name: str = "sponsorship", address: str = "testclient") -> datetime:
    """The end of the window of the count of this limit and address."""
    bucket = hashlib.sha256(f"{name}\n{address}".encode()).hexdigest()
    with engine.connect() as connection:
        query = select(RateLimitCount.expires_at).where(RateLimitCount.bucket == bucket)
        value = connection.scalar(query)
    assert value is not None
    return value


def donate(client: TestClient) -> Response:
    """POST /donations of RM 25 to milo-vaccines with a new key."""
    body = {"campaign_id": "milo-vaccines", "amount": 25}
    return client.post("/donations", json=body, headers={"Idempotency-Key": str(uuid.uuid4())})


def refused_in_time(engine: Engine, name: str, send: Callable[[], Response]) -> Response:
    """Send the request. It must be the B-33 429, with the Retry-After of the stored window."""
    before = now(engine)
    response = send()
    after = now(engine)
    end = expiry(engine, name)
    low, high = (max(1, math.ceil((end - time).total_seconds())) for time in (after, before))
    assert (response.status_code, response.json()) == (429, {"detail": "Too many requests"})
    wait = response.headers["Retry-After"]
    assert re.fullmatch(r"[0-9]+", wait, flags=re.ASCII)
    assert low <= int(wait) <= high
    return response


def test_the_real_limit_is_30_in_one_hour_and_the_31st_gets_429(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(rate_limit, "FACTOR", 1)
    before_records = records(engine)
    start = now(engine)
    first = sponsor(client).status_code
    end = now(engine)
    statuses = [first] + [sponsor(client).status_code for _ in range(29)]
    assert statuses == [201] * 30
    assert start + HOUR <= expiry(engine) <= end + HOUR

    refused = refused_in_time(engine, "sponsorship", lambda: sponsor(client))
    assert 3500 < int(refused.headers["Retry-After"]) <= 3600
    assert records(engine) == before_records + 30


def test_the_429_of_the_sponsorship_is_the_429_of_the_donation(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    set_limit(monkeypatch, "donation", 1)
    assert (sponsor(client).status_code, donate(client).status_code) == (201, 201)
    before = records(engine)

    ours = refused_in_time(engine, "sponsorship", lambda: sponsor(client))
    theirs = refused_in_time(engine, "donation", lambda: donate(client))
    assert (ours.status_code, ours.json()) == (theirs.status_code, theirs.json())
    assert ours.headers.keys() == theirs.headers.keys()
    assert ours.headers["content-type"] == theirs.headers["content-type"]
    assert records(engine) == before


def test_at_the_limit_each_request_gets_429_and_adds_no_record(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    key = uuid.uuid4()
    assert sponsor(client, key=key).status_code == 201
    before = records(engine)

    refused_in_time(engine, "sponsorship", lambda: sponsor(client, key=key))
    unknown = {"campaign_ids": ["no-such-campaign"], "amount": 500}
    refused_in_time(engine, "sponsorship", lambda: sponsor(client, body=unknown))
    assert records(engine) == before


def test_the_donation_and_the_sponsorship_limits_count_apart(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    set_limit(monkeypatch, "donation", 1)
    assert donate(client).status_code == 201
    refused_in_time(engine, "donation", lambda: donate(client))
    assert sponsor(client, body={"campaign_ids": TWO, "amount": 500}).status_code == 201
    refused_in_time(engine, "sponsorship", lambda: sponsor(client))
