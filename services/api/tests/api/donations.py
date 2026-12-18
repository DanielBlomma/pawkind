"""Helpers of the donation tests."""

import uuid
from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, func, select

from app.db.models import DonationSimulation


def donate(
    client: TestClient, body: Any = None, key: uuid.UUID | str | None = None, **fields: Any
) -> Response:
    """POST /donations. The default is RM 25 to milo-vaccines with a new key."""
    json = body if body is not None else {"campaign_id": "milo-vaccines", "amount": 25, **fields}
    headers = {"Idempotency-Key": str(key or uuid.uuid4())}
    return client.post("/donations", json=json, headers=headers)


def new_records(engine: Engine) -> int:
    """The number of donation records that the API added (the seed records have no key)."""
    query = select(func.count()).where(DonationSimulation.idempotency_key.is_not(None))
    with engine.connect() as connection:
        return connection.scalar(query) or 0
