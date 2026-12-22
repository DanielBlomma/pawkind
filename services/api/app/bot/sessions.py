"""The flagged sessions of the review queue (B-72).

The API computes the features of each session from its own visit events, with the same
definitions as notebook 05 (app/bot/predict.py). This module only reads: a flag never blocks,
deletes or changes a donation, a click or a share (#2107).
"""

import uuid
from collections import defaultdict
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.bot import model as bot_model
from app.bot.predict import class_features, flag, score
from app.bot.reason import reason
from app.db.models import VisitEvent


def session_events(session: Session) -> dict[uuid.UUID, list[VisitEvent]]:
    """The events of each session, in time order. The purge keeps only 30 days."""
    groups: dict[uuid.UUID, list[VisitEvent]] = defaultdict(list)
    for event in session.scalars(select(VisitEvent).order_by(VisitEvent.created_at, VisitEvent.id)):
        groups[event.session_id].append(event)
    return groups


def features(events: list[VisitEvent]) -> dict[str, float]:
    """The features of one session. The user agent class is the class of its first event."""
    records = [
        {
            "time": e.created_at.timestamp(),
            "kind": e.kind,
            "campaign": e.campaign,
            "amount": None if e.amount is None else float(e.amount),
        }
        for e in events
    ]
    return class_features(records, events[0].ua_class)


def flagged(session: Session) -> list[dict[str, Any]]:
    """The sessions with a score at or above the threshold, oldest first. No IP hash, no class."""
    model = bot_model.MODEL
    if model is None:
        return []
    items = []
    for session_id, events in session_events(session).items():
        values = features(events)
        if flag(model, values):
            items.append(
                {
                    "session": session_id.hex[:8],
                    "first_at": events[0].created_at,
                    "last_at": events[-1].created_at,
                    "events": len(events),
                    "score": round(score(model, values), 3),
                    "reason": reason(model, values),
                }
            )
    return sorted(items, key=lambda item: (item["first_at"], item["session"]))
