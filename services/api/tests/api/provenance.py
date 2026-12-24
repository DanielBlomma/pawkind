"""Helpers of the provenance tests (B-32): a campaign with an AI draft and approvals."""

import secrets
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select, update
from sqlalchemy.orm import Session

from app.db.models import Campaign, Member, Moderator, WorkflowRun
from tests.api.moderation import MODERATOR
from tests.api.shelter_campaigns import SHELTER, add_photo, create, path, publish

# Made at run time, so that no secret-like value is in the repo (#2681).
SECRET = "sk-" + secrets.token_hex(20)
PRIVATE = "Private note: the owner of Milo lives at Jalan Rahsia 7."
MEMBER = f"staff@{SHELTER}.example"  # The email of client_of(client, engine, SHELTER).


def provenance_of(client: TestClient, campaign: str, shelter: str | None = SHELTER) -> Any:
    """GET the provenance: with the shelter path, or with the moderation path for None."""
    if shelter is None:
        return client.get(f"/moderation/campaigns/{campaign}/provenance")
    return client.get(path(campaign, shelter, "/provenance"))


def finish_draft(engine: Engine, campaign: str, data: Any = None, **columns: Any) -> None:
    """Do the work of the worker: the job succeeded with a model draft, extra data and columns."""
    with Session(engine) as session, session.begin():
        campaign_id = session.scalar(select(Campaign.id).where(Campaign.slug == campaign))
        key = f"campaign_draft:{campaign_id}"
        job = session.scalar(select(WorkflowRun).where(WorkflowRun.idempotency_key == key))
        assert job is not None
        draft = {"model": "test-model-1", "prompt_version": "test", "tokens": 9, "parts": {}}
        values = {"state": "succeeded", "data": {"draft": draft, **job.data, **(data or {})}}
        session.execute(
            update(WorkflowRun).where(WorkflowRun.id == job.id).values(**{**values, **columns})
        )


def drafted_and_rejected(
    member: TestClient, moderator: TestClient, engine: Engine, **job: Any
) -> str:
    """A new campaign: an AI draft, the approval of revision 1, and a rejection of the moderator.
    The job values (data, history, error) go to finish_draft.
    """
    campaign: str = create(member)["id"]
    assert member.post(path(campaign, end="/draft")).status_code == 200
    finish_draft(engine, campaign, **job)
    add_photo(member, campaign)
    assert publish(member, campaign, 1).status_code == 200
    rejected = moderator.post(f"/moderation/campaigns/{campaign}/reject", json={"reason": PRIVATE})
    assert rejected.status_code == 204, rejected.text
    return campaign


def ids(engine: Engine) -> tuple[str, str]:
    """The ids of the member of SHELTER and of the moderator, as in the answer."""
    with Session(engine) as session:
        member = session.scalar(select(Member.id).where(Member.email == MEMBER))
        moderator = session.scalar(select(Moderator.id).where(Moderator.email == MODERATOR))
    return str(member), str(moderator)
