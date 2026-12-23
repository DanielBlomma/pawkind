"""B-115 K1 (tester): the real "sponsorship" limit gives the same 429 as the other B-33 limits."""

import hashlib
import uuid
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


def expiry(engine: Engine, address: str = "testclient") -> datetime:
    """The end of the window of the "sponsorship" count of this address."""
    bucket = hashlib.sha256(f"sponsorship\n{address}".encode()).hexdigest()
    with engine.connect() as connection:
        query = select(RateLimitCount.expires_at).where(RateLimitCount.bucket == bucket)
        value = connection.scalar(query)
    assert value is not None
    return value


def donate(client: TestClient) -> Response:
    """POST /donations of RM 25 to milo-vaccines with a new key."""
    body = {"campaign_id": "milo-vaccines", "amount": 25}
    return client.post("/donations", json=body, headers={"Idempotency-Key": str(uuid.uuid4())})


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

    refused = sponsor(client)
    assert (refused.status_code, refused.json()) == (429, {"detail": "Too many requests"})
    wait = int(refused.headers["Retry-After"])
    assert 0 < wait <= 3600
    assert records(engine) == before_records + 30


def test_the_429_of_the_sponsorship_is_the_429_of_the_donation(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    set_limit(monkeypatch, "donation", 1)
    assert (sponsor(client).status_code, donate(client).status_code) == (201, 201)
    before = records(engine)

    ours, theirs = sponsor(client), donate(client)
    assert (ours.status_code, ours.json()) == (theirs.status_code, theirs.json())
    assert ours.status_code == 429
    assert ours.headers.keys() == theirs.headers.keys()
    assert ours.headers["content-type"] == theirs.headers["content-type"]
    assert ours.headers["Retry-After"].isdigit() and theirs.headers["Retry-After"].isdigit()
    assert records(engine) == before


def test_at_the_limit_each_request_gets_429_and_adds_no_record(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    key = uuid.uuid4()
    assert sponsor(client, key=key).status_code == 201
    before = records(engine)

    same_key = sponsor(client, key=key)
    unknown = sponsor(client, body={"campaign_ids": ["no-such-campaign"], "amount": 500})
    for response in (same_key, unknown):
        assert (response.status_code, response.json()) == (429, {"detail": "Too many requests"})
        assert response.headers["Retry-After"].isdigit()
    assert records(engine) == before


def test_the_donation_and_the_sponsorship_limits_count_apart(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "sponsorship", 1)
    set_limit(monkeypatch, "donation", 1)
    assert donate(client).status_code == 201
    assert donate(client).status_code == 429
    assert sponsor(client, body={"campaign_ids": TWO, "amount": 500}).status_code == 201
    assert sponsor(client).status_code == 429
