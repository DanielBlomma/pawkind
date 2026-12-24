"""B-83: the review queue gives the evidence of a campaign that a member made in the editor, one
time, and only for that campaign of that shelter (#2129).
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.moderation import moderator_of
from tests.api.shelter_campaigns import add_photo, create, edit, member, publish
from tests.api.test_contract import assert_agrees_with_the_schema

OTHER = "paws-haven-kl"  # Another approved seed shelter.
OTHER_FILE = ("other-shelter.png", "image/png")


def send_to_review(client: TestClient, engine: Engine, shelter: str, name: str, kind: str) -> str:
    staff = member(client, engine, shelter)
    campaign = create(staff, shelter, evidence={"name": name, "type": kind})["id"]
    assert edit(staff, campaign, shelter).status_code == 201
    add_photo(staff, campaign, shelter)
    assert publish(staff, campaign, 2, shelter).status_code == 200
    return str(campaign)


@pytest.mark.parametrize(
    "name, kind", [("vet-estimate.pdf", "application/pdf"), ("x-ray.jpg", "image/jpeg")]
)
def test_the_queue_shows_the_evidence_of_an_editor_campaign(
    client: TestClient, engine: Engine, name: str, kind: str
) -> None:
    own = send_to_review(client, engine, "selangor-stray-care", name, kind)
    other = send_to_review(client, engine, OTHER, *OTHER_FILE)

    response = moderator_of(client, engine).get("/moderation/queue")

    assert response.status_code == 200
    assert_agrees_with_the_schema("/moderation/queue", response)
    files = {
        c["id"]: [(e["uri"], e["content_type"]) for e in c["evidence"]]
        for c in response.json()["campaigns"]
    }
    assert files[own] == [(name, kind)]
    assert files[other] == [OTHER_FILE]
    assert all((name, kind) not in found for slug, found in files.items() if slug != own)
