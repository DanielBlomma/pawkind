"""B-26 criterion 5: no code path rejects a campaign without a moderator decision.

1. In the code of the API, each campaign status write is in a fixed list, and only
   app/moderation/decisions.py writes "rejected".
2. The seed has no rejected campaign.
3. Each endpoint without the moderator leaves each campaign status as it is.
"""

import re
import uuid
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.seed import load_fixtures
from tests.api.login import client_of
from tests.api.moderation import report, state
from tests.api.signup import new_shelter

APP = Path(__file__).resolve().parents[2] / "app"
# An attribute write (x.status = ...), a keyword argument (status=... at the start of a
# line, or after "(" or ","), an UPDATE, or a setattr call.
WRITES = re.compile(
    r"\.status\s*=[^=]|^\s*status\s*=(?!=)|[,(]\s*status\s*=(?!=)"
    r"|values\(.*\bstatus\b|update\(\s*Campaign|\bsetattr\s*\("
)
ALLOWED = {
    # The moderator decision.
    ("moderation/decisions.py", 'campaign.status = "rejected"'),
    ("moderation/decisions.py", 'campaign.status = "published"'),
    # Campaign(status=item["status"]): the seed, see the test below.
    ("seed/__init__.py", 'status=item["status"],'),
    # B-22: a new shelter campaign is a draft.
    ("shelter_campaigns/queries.py", 'status="draft",'),
    # B-22: the shelter sends the draft to the moderator review.
    ("shelter_campaigns/routes.py", 'campaign.status = "in_review"'),
    # B-22: the response model reads the status; it does not write it.
    ("shelter_campaigns/routes.py", "status=campaign.status,  # type: ignore[arg-type]"),
    # A local read of the shelter review status; it does not write a campaign status.
    ("shelters/routes.py", "status = queries.review_status(session, shelter)"),
}


def test_only_the_moderator_decision_writes_a_campaign_status() -> None:
    found = {
        (str(path.relative_to(APP)), line.strip())
        for path in APP.rglob("*.py")
        for line in path.read_text().splitlines()
        if WRITES.search(line)
    }
    assert found == ALLOWED
    rejected = {file for file, line in found if "rejected" in line}
    assert rejected == {"moderation/decisions.py"}


def test_the_guard_sees_a_multiline_status_argument() -> None:
    # Campaign(\n    status = "rejected",\n): the argument is on a line of its own.
    assert WRITES.search('    status = "rejected",')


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
