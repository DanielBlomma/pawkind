"""B-26 criterion 5: no code path rejects a campaign without a moderator decision.

1. In the code of the API, each campaign status write is in a fixed list, and only
   app/moderation/decisions.py writes "rejected".
2. The seed has no rejected campaign.
3. Each endpoint without the moderator leaves each campaign status as it is.
"""

import uuid
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.seed import load_fixtures
from tests.api.login import client_of
from tests.api.moderation import report, state
from tests.api.signup import new_shelter
from tests.api.status_writes import status_writes

APP = Path(__file__).resolve().parents[2] / "app"
# (file, written value) for each campaign status write in the app. A list, not a set:
# a second write of the same value in the same file also makes the test fail.
ALLOWED = sorted(
    [
        # The moderator decision.
        ("moderation/decisions.py", "'rejected'"),
        ("moderation/decisions.py", "'published'"),
        # Campaign(status=item["status"]): the seed, see the test below.
        ("seed/__init__.py", "item['status']"),
        # B-22: a new shelter campaign is a draft.
        ("shelter_campaigns/queries.py", "'draft'"),
        # B-22: the shelter sends the draft to the moderator review.
        ("shelter_campaigns/routes.py", "'in_review'"),
        # B-22: the response model reads the status; it does not write it.
        ("shelter_campaigns/routes.py", "campaign.status"),
        # Answer data that reads a status; it does not write a campaign status.
        ("main.py", "'ok'"),  # The health answer {"status": "ok"}.
        ("moderation/queries.py", "campaign.status"),  # The moderation queue.
        ("moderation/duplicates.py", "row.status"),  # B-33: the status in a duplicate mark.
        ("provenance/queries.py", "job.state"),  # B-32: the AI draft job state.
        ("provenance/queries.py", "APPROVALS[e.action][1]"),  # B-32: the approval.
    ]
)


def test_only_the_moderator_decision_writes_a_campaign_status() -> None:
    found = sorted(
        (str(path.relative_to(APP)), value)
        for path in APP.rglob("*.py")
        for value in status_writes(path.read_text())
    )
    assert found == ALLOWED
    rejected = {file for file, value in found if "rejected" in value}
    assert rejected == {"moderation/decisions.py"}


def test_the_seed_has_no_rejected_campaign() -> None:
    statuses = {c["status"] for c in load_fixtures()["campaigns"]}
    assert statuses == {"draft", "in_review", "published"}


def test_no_endpoint_without_the_moderator_rejects_a_campaign(
    client: TestClient, engine: Engine
) -> None:
    before = state(engine)["campaigns"]
    member = client_of(client, engine, "paws-haven-kl")
    waiting, slug = new_shelter(client)
    for who in (client, member, waiting):
        for campaign in before:
            report(who, campaign, reason="duplicate", note="reject")
            donation = {"campaign_id": campaign, "amount": 10}
            who.post("/donations", json=donation, headers={"Idempotency-Key": str(uuid.uuid4())})
        sponsorship = {"campaign_ids": list(before), "amount": 1000}
        who.post("/sponsorships", json=sponsorship, headers={"Idempotency-Key": str(uuid.uuid4())})
        for shelter in ("paws-haven-kl", slug):
            who.post(f"/shelters/{shelter}/publish")
        for campaign in before:
            who.post(f"/moderation/campaigns/{campaign}/reject", json={"reason": "x"})
    assert state(engine)["campaigns"] == before
    assert "rejected" not in before.values()
