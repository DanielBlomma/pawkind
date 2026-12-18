"""B-26 criteria 1 and 2: the moderator approves or rejects a campaign, with a reason for a
rejection. Each decision makes one AuditEvent. A rejected campaign is not public.
"""

import uuid

from fastapi.testclient import TestClient
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app.db.models import Campaign
from tests.api.moderation import MODERATOR, REASON, events, moderator_of, report, state


def public(client: TestClient, campaign: str) -> tuple[bool, int]:
    """(in the public list, status of the public page) of the campaign."""
    listed = campaign in {c["id"] for c in client.get("/campaigns").json()}
    return listed, client.get(f"/campaigns/{campaign}").status_code


def test_an_approved_campaign_in_review_is_published(client: TestClient, engine: Engine) -> None:
    moderator = moderator_of(client, engine)
    assert public(client, "gebu-dental-care") == (False, 404)

    assert moderator.post("/moderation/campaigns/gebu-dental-care/approve").status_code == 204
    assert public(client, "gebu-dental-care") == (True, 200)
    assert moderator.get("/moderation/queue").json()["campaigns"] == []
    assert events(engine) == [("campaign.approve", "campaign", MODERATOR)]


def test_an_incomplete_campaign_is_not_published(client: TestClient, engine: Engine) -> None:
    with Session(engine) as session, session.begin():
        session.execute(
            update(Campaign).where(Campaign.slug == "gebu-dental-care").values(story=None)
        )
    moderator = moderator_of(client, engine)
    before = state(engine)

    response = moderator.post("/moderation/campaigns/gebu-dental-care/approve")
    assert (response.status_code, response.json()) == (
        409,
        {"detail": "The campaign is not complete"},
    )
    assert state(engine) == before
    assert public(client, "gebu-dental-care") == (False, 404)


def test_an_approved_reported_campaign_stays_published(client: TestClient, engine: Engine) -> None:
    moderator = moderator_of(client, engine)
    assert report(client, "milo-vaccines", reason="wrong_facts") == 204

    assert moderator.post("/moderation/campaigns/milo-vaccines/approve").status_code == 204
    assert public(client, "milo-vaccines") == (True, 200)
    assert moderator.get("/moderation/queue").json()["reported"] == []
    assert state(engine)["open"] == 0
    # Without open reports, it is not in the queue.
    assert moderator.post("/moderation/campaigns/milo-vaccines/approve").status_code == 409


def test_a_rejected_campaign_is_not_public(client: TestClient, engine: Engine) -> None:
    moderator = moderator_of(client, engine)
    for campaign in ("gebu-dental-care", "milo-vaccines"):
        assert report(client, "milo-vaccines") == 204
        reject = moderator.post(f"/moderation/campaigns/{campaign}/reject", json={"reason": REASON})

        assert reject.status_code == 204
        assert state(engine)["campaigns"][campaign] == "rejected"
        assert public(client, campaign) == (False, 404)
        assert report(client, campaign) == 404
        donate = {"campaign_id": campaign, "amount": 20}
        key = {"Idempotency-Key": str(uuid.uuid4())}
        assert client.post("/donations", json=donate, headers=key).status_code == 404
        [entry] = moderator.get(f"/moderation/campaigns/{campaign}/history").json()
        assert (entry["action"], entry["moderator"], entry["reason"]) == (
            "campaign.reject",
            MODERATOR,
            REASON,
        )
    assert state(engine)["open"] == 0
    assert events(engine) == [("campaign.reject", "campaign", MODERATOR)] * 2
    queue = moderator.get("/moderation/queue").json()
    assert queue["campaigns"] == queue["reported"] == []


def test_a_decision_is_only_for_a_campaign_in_the_queue(client: TestClient, engine: Engine) -> None:
    moderator = moderator_of(client, engine)
    assert (
        moderator.post(
            "/moderation/campaigns/gebu-dental-care/reject", json={"reason": REASON}
        ).status_code
        == 204
    )
    before = state(engine)
    targets = {
        "gebu-dental-care": 409,  # Rejected.
        "milo-vaccines": 409,  # Published, with no report.
        "tompok-skin-treatment": 409,  # Draft.
        "no-such-campaign": 404,
        "a%00b": 404,
    }
    for campaign, status in targets.items():
        for action, body in (("approve", None), ("reject", {"reason": REASON})):
            response = moderator.post(f"/moderation/campaigns/{campaign}/{action}", json=body)
            assert response.status_code == status, (campaign, action)
    assert state(engine) == before
    assert moderator.get("/moderation/campaigns/milo-vaccines/history").json() == []
    assert moderator.get("/moderation/campaigns/no-such-campaign/history").status_code == 404
