"""Helpers of the rate limit tests (B-33)."""

import uuid
from datetime import UTC, datetime

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, update

from app import rate_limit
from app.db.models import RateLimitCount

# The value that the web server and the API share in the tests. It is not a real value of staging.
WEB_SERVER = "the-web-server-of-the-test"


def set_limit(monkeypatch: pytest.MonkeyPatch, name: str, count: int, seconds: int = 60) -> None:
    """A low limit with no test factor."""
    monkeypatch.setattr(rate_limit, "FACTOR", 1)
    monkeypatch.setitem(rate_limit.LIMITS, name, rate_limit.Limit(count, seconds))


def from_web(address: str, proof: str = WEB_SERVER) -> dict[str, str]:
    """The headers of the web server for a request of a browser with this address."""
    return {"X-Client-Address": address, "X-Web-Server-Proof": proof}


def refused(response: Response, longer_than: int = 0, at_most: int = 60) -> bool:
    """True for a 429 with a Retry-After in seconds."""
    wait = int(response.headers.get("Retry-After", "0"))
    expected = (429, {"detail": "Too many requests"})
    return (response.status_code, response.json()) == expected and longer_than < wait <= at_most


def end_the_windows(engine: Engine) -> None:
    """The time of each count ends, as after the window."""
    with engine.begin() as connection:
        connection.execute(
            update(RateLimitCount).values(expires_at=datetime(2026, 1, 1, tzinfo=UTC))
        )


def donate_as(client: TestClient, headers: dict[str, str]) -> int:
    """POST /donations of RM 25 to milo-vaccines with a new key and these headers."""
    body = {"campaign_id": "milo-vaccines", "amount": 25}
    key = {"Idempotency-Key": str(uuid.uuid4())}
    return client.post("/donations", json=body, headers={**key, **headers}).status_code
