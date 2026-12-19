"""Helpers of the moderator and report tests (B-26)."""

from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.models import AuditEvent, Campaign, CampaignReport, Moderator, Shelter
from tests.api.login import client_of

MODERATOR = "staff@moderator.example"  # The email of client_of(client, engine, None).
REASON = "The cost estimate is not of a vet clinic."


def moderator_of(client: TestClient, engine: Engine) -> TestClient:
    return client_of(client, engine, None)


def report(client: TestClient, campaign: str, **body: Any) -> int:
    return client.post(
        f"/campaigns/{campaign}/reports", json={"reason": "other", **body}
    ).status_code


def state(engine: Engine) -> dict[str, Any]:
    """Each shelter and campaign status, the audit events and the open reports."""
    with Session(engine) as session:
        return {
            "shelters": dict(session.execute(select(Shelter.slug, Shelter.review_status)).all()),
            "campaigns": dict(session.execute(select(Campaign.slug, Campaign.status)).all()),
            "events": session.scalar(select(func.count()).select_from(AuditEvent)),
            "open": session.scalar(select(func.count()).where(CampaignReport.closed_at.is_(None))),
        }


def events(engine: Engine) -> list[tuple[str, str, str]]:
    """(action, target type, moderator email) of each audit event."""
    query = select(AuditEvent.action, AuditEvent.target_type, Moderator.email).outerjoin(
        Moderator, AuditEvent.actor_moderator_id == Moderator.id
    )
    with Session(engine) as session:
        return [tuple(row) for row in session.execute(query)]  # type: ignore[misc]
