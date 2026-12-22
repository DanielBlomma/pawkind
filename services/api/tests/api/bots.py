"""Helpers of the bot session tests (B-72 T3)."""

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.db.models import VisitEvent

START = datetime(2026, 12, 20, 8, 0, tzinfo=UTC)
CAMPAIGNS = ["milo-vaccines", "putih-food", "bella-leg-surgery", "gebu-dental-care"]


def add(engine: Engine, session_id: uuid.UUID, events: list[dict[str, Any]], ua: str) -> None:
    """Write the events of one session. Each event has time (seconds after START) and kind."""
    with Session(engine) as session, session.begin():
        for e in events:
            session.add(
                VisitEvent(
                    session_id=session_id,
                    kind=e["kind"],
                    campaign=e.get("campaign", CAMPAIGNS[0]),
                    amount=e.get("amount"),
                    ua_class=ua,
                    ip_hash="a" * 64,
                    created_at=START + timedelta(seconds=e["time"]),
                )
            )


def bot_session(engine: Engine, start: float = 0) -> uuid.UUID:
    """A script: 30 clicks, one each 1.5 s, over all campaigns, with a curl user agent."""
    events = [
        {"time": start + 1.5 * i, "kind": "click", "campaign": CAMPAIGNS[i % len(CAMPAIGNS)]}
        for i in range(30)
    ]
    session_id = uuid.uuid4()
    add(engine, session_id, events, "automation")
    return session_id


def donor_session(engine: Engine) -> uuid.UUID:
    """A normal donor: a click, a donation 40 s later and a share 25 s after that."""
    events = [
        {"time": 0, "kind": "click"},
        {"time": 40, "kind": "donation", "amount": 25},
        {"time": 65, "kind": "share"},
    ]
    session_id = uuid.uuid4()
    add(engine, session_id, events, "browser")
    return session_id
