"""Helpers of the sponsorship tests."""

import uuid
from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, func, select

from app.db.models import SponsorPreference

TWO = ["milo-vaccines", "bella-leg-surgery"]


def sponsor(
    client: TestClient, body: Any = None, key: uuid.UUID | str | None = None, **fields: Any
) -> Response:
    """POST /sponsorships. The default is RM 500 to milo-vaccines and bella-leg-surgery."""
    json = body if body is not None else {"campaign_ids": TWO, "amount": 500, **fields}
    headers = {"Idempotency-Key": str(key or uuid.uuid4())}
    return client.post("/sponsorships", json=json, headers=headers)


def records(engine: Engine) -> int:
    """The number of sponsorship records."""
    with engine.connect() as connection:
        return connection.scalar(select(func.count()).select_from(SponsorPreference)) or 0


def sponsor_as(client: TestClient, headers: dict[str, str]) -> int:
    """POST /sponsorships of RM 500 to the two campaigns of TWO with a new key and these headers."""
    key = {"Idempotency-Key": str(uuid.uuid4())}
    body = {"campaign_ids": TWO, "amount": 500}
    return client.post("/sponsorships", json=body, headers={**key, **headers}).status_code
