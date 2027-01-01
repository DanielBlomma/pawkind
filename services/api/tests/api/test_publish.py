"""B-62 criterion 3: a shelter that waits for review cannot publish a campaign."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.auth import review
from tests.api import shelter_campaigns as campaigns
from tests.api.login import account, client_of
from tests.api.signup import new_shelter

WAITING = (403, {"detail": "Waiting for review"})


def publish(client: TestClient, shelter: str) -> tuple[int, object]:
    response = client.post(f"/shelters/{shelter}/publish")
    return response.status_code, response.json() if response.content else None


def test_a_shelter_that_waits_for_review_cannot_publish(client: TestClient, engine: Engine) -> None:
    member, slug = new_shelter(client)

    assert publish(member, slug) == WAITING
    assert publish(member, slug) == WAITING

    with Session(engine) as session, session.begin():
        review.approve(session, slug, account(engine, None))
    assert publish(member, slug) == (204, None)
    assert member.get("/auth/me").json()["shelter_status"] == "approved"


def test_an_approved_seed_shelter_can_publish(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, "selangor-stray-care")

    assert publish(member, "selangor-stray-care") == (204, None)


def test_only_a_member_of_the_shelter_can_publish(client: TestClient, engine: Engine) -> None:
    _, slug = new_shelter(client)
    moderator = client_of(client, engine, None)
    no_access = (403, {"detail": "No access to this shelter"})

    for shelter in (slug, "paws-haven-kl", "no-such-shelter"):
        assert publish(client, shelter) == (401, {"detail": "Login required"})
        assert publish(moderator, shelter) == no_access


def test_the_old_endpoint_keeps_a_complete_draft_and_the_campaign_endpoint_sends_it(
    client: TestClient, engine: Engine
) -> None:
    """B-224: POST /shelters/{shelter_id}/publish only examines the review status of the shelter."""
    member = campaigns.member(client, engine)
    campaign = campaigns.create(member)["id"]
    campaigns.add_photo(member, campaign)
    before = campaigns.counts(engine)
    draft = member.get(campaigns.path(campaign))
    assert (draft.status_code, draft.json()["status"]) == (200, "draft")

    assert publish(member, campaigns.SHELTER) == (204, None)
    after = member.get(campaigns.path(campaign))
    assert (after.status_code, after.json()) == (200, draft.json())
    assert campaigns.counts(engine) == before

    # The draft was complete: the endpoint with the campaign id sends it to the moderator.
    assert campaigns.publish(member, campaign, 1).status_code == 200
    assert campaigns.status_of(engine, campaign) == "in_review"
