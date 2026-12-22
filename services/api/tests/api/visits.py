"""Helpers of the visit event tests (B-72 T2)."""

import uuid
from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, inspect, select, text
from sqlalchemy.orm import Session

from app.db.models import VisitEvent

IP = "203.0.113.42"  # A documentation address (RFC 5737), not a real visitor.
AGENT = (
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/131.0 Mobile Safari/537.36"
)
SALT = "salt-for-tests"  # Not a secret: a deploy gets its own salt from the environment.


def visit(session: uuid.UUID, agent: str = AGENT) -> dict[str, str]:
    """The headers that the web server sends for the browser."""
    return {"X-Visit-Session": str(session), "X-Visit-IP": IP, "User-Agent": agent}


def donate(client: TestClient, headers: dict[str, str], **body: Any) -> Response:
    json = {"campaign_id": "milo-vaccines", "amount": 25, **body}
    key = {"Idempotency-Key": str(uuid.uuid4())}
    return client.post("/donations", json=json, headers=headers | key)


def event(client: TestClient, headers: dict[str, str], kind: str = "click") -> Response:
    body = {"kind": kind, "campaign_id": "milo-vaccines"}
    return client.post("/events", json=body, headers=headers)


def rows(engine: Engine) -> list[VisitEvent]:
    with Session(engine) as session:
        return list(session.scalars(select(VisitEvent).order_by(VisitEvent.created_at)))


def all_text(engine: Engine) -> str:
    """Each row of each table as text, so that a test can search all columns."""
    with engine.connect() as connection:
        tables = inspect(connection).get_table_names()
        parts = [connection.execute(text(f'SELECT t::text FROM "{t}" t')).scalars() for t in tables]
        return "\n".join(str(row) for part in parts for row in part)
