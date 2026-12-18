"""B-26 criterion 5: no code path rejects a campaign without a moderator decision.

1. In the code of the API, only app/moderation/decisions.py writes a campaign status.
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
# An attribute write (x.status = ...), a keyword argument (status=...), or an UPDATE.
WRITES = re.compile(r"\.status\s*=[^=]|^\s*status=|values\(.*\bstatus\b|update\(\s*Campaign")
ALLOWED = {
    "moderation/decisions.py",  # The moderator decision.
    "seed/__init__.py",  # Campaign(status=item["status"]): the seed, see the test below.
}


def test_only_the_moderator_decision_writes_a_campaign_status() -> None:
    found = {
        str(path.relative_to(APP))
        for path in APP.rglob("*.py")
        for line in path.read_text().splitlines()
        if WRITES.search(line)
    }
    assert found == ALLOWED
    assert "moderation/decisions.py" in found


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
