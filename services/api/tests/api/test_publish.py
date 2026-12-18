"""B-62 criterion 3: a shelter that waits for review cannot publish a campaign."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.auth import review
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
