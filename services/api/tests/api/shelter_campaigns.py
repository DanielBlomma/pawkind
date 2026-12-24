"""Helpers of the tests of the campaign endpoints of a shelter (B-22)."""

from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select, update
from sqlalchemy.orm import Session

from app.db.models import AuditEvent, Campaign, CampaignRevision, Shelter, WorkflowRun
from tests.api.login import client_of
from tests.api.photos import image_bytes

SHELTER = "selangor-stray-care"  # An approved seed shelter.
FACTS: dict[str, Any] = {
    "animal_name": "Milo",
    "species": "cat",
    "age": "2 years",
    "care_need": "an eye operation",
    "target": 1200,
    "evidence": {"name": "vet-estimate.pdf", "type": "application/pdf"},
}
PARTS = {"title": "Help Milo see", "story": "Milo is a calm cat.", "need": "RM 1,200 for the eye."}


def member(client: TestClient, engine: Engine, shelter: str = SHELTER) -> TestClient:
    return client_of(client, engine, shelter)


def create(client: TestClient, shelter: str = SHELTER, locale: str = "en", **facts: Any) -> Any:
    response = client.post(
        f"/shelters/{shelter}/campaigns", json={"locale": locale, "facts": {**FACTS, **facts}}
    )
    assert response.status_code == 201, response.text
    return response.json()


def path(campaign: str, shelter: str = SHELTER, end: str = "") -> str:
    return f"/shelters/{shelter}/campaigns/{campaign}{end}"


def edit(client: TestClient, campaign: str, shelter: str = SHELTER) -> Any:
    return client.post(path(campaign, shelter, "/revisions"), json={"parts": PARTS})


def publish(client: TestClient, campaign: str, revision: int, shelter: str = SHELTER) -> Any:
    return client.post(path(campaign, shelter, "/publish"), json={"revision": revision})


def counts(engine: Engine) -> tuple[int | None, ...]:
    """The number of campaigns, revisions, audit events and jobs, to prove that nothing changed."""
    with Session(engine) as session:
        return tuple(
            session.scalar(select(func.count()).select_from(model))
            for model in (Campaign, CampaignRevision, AuditEvent, WorkflowRun)
        )


def status_of(engine: Engine, campaign: str) -> str | None:
    with Session(engine) as session:
        return session.scalar(select(Campaign.status).where(Campaign.slug == campaign))


def set_review_status(engine: Engine, shelter: str, status: str) -> None:
    with Session(engine) as session, session.begin():
        session.execute(update(Shelter).where(Shelter.slug == shelter).values(review_status=status))


def add_photo(client: TestClient, campaign: str, shelter: str = SHELTER) -> str:
    """Upload one generated photo to the campaign (B-23), as a send needs it (B-66)."""
    files = {"file": ("animal.png", image_bytes("PNG"), "image/png")}
    response = client.post(path(campaign, shelter, "/photos"), files=files)
    assert response.status_code == 201, response.text
    return str(response.json()["id"])


def end_translation(engine: Engine, campaign: str, state: str = "succeeded", **data: Any) -> None:
    """End the translation job of the campaign (B-66), as the worker does. No worker runs in the
    API tests. Without data, the translation failed as with no model ("unavailable").
    """
    record = data or {"parts": None, "error": "unavailable"}
    with Session(engine) as session, session.begin():
        found = session.scalars(select(Campaign).where(Campaign.slug == campaign)).one()
        key = f"campaign_translation:{found.id}"
        job = session.scalars(select(WorkflowRun).where(WorkflowRun.idempotency_key == key)).one()
        job.state = state
        job.data = {**job.data, "translation": record}
