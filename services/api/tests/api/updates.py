"""Helpers of the tests of the progress updates of a shelter (B-32)."""

from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.models import AuditEvent, ProgressUpdate

CAMPAIGN = "bella-leg-surgery"  # A published seed campaign of selangor-stray-care.
TEXT = "Bella walked on all four legs today."


def post_update(client: TestClient, shelter: str, campaign: str, **body: Any) -> Response:
    """POST an update. The default body is an approved update in English."""
    json = {"locale": "en", "text": TEXT, "approved": True, **body}
    return client.post(f"/shelters/{shelter}/campaigns/{campaign}/updates", json=json)


def public_updates(client: TestClient, campaign: str) -> list[Any]:
    response = client.get(f"/campaigns/{campaign}")
    assert response.status_code == 200, response.text
    return response.json()["updates"]  # type: ignore[no-any-return]


def update_counts(engine: Engine) -> tuple[int | None, ...]:
    """The number of updates and audit events, to prove that a refused request kept nothing."""
    with Session(engine) as session:
        return tuple(
            session.scalar(select(func.count()).select_from(model))
            for model in (ProgressUpdate, AuditEvent)
        )
