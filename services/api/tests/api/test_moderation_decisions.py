"""B-26 criteria 1 and 2: the moderator approves or rejects a shelter, with a reason for a
rejection, and each decision makes one AuditEvent.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.moderation import MODERATOR, REASON, events, moderator_of, state
from tests.api.signup import new_shelter


def test_an_approved_shelter_can_publish(client: TestClient, engine: Engine) -> None:
    member, slug = new_shelter(client)
    moderator = moderator_of(client, engine)

    assert moderator.post(f"/moderation/shelters/{slug}/approve").status_code == 204
    assert member.post(f"/shelters/{slug}/publish").status_code == 204
    assert member.get("/auth/me").json()["shelter_status"] == "approved"
    assert moderator.get("/moderation/queue").json()["shelters"] == []
    assert events(engine) == [("shelter.approve", "shelter", MODERATOR)]
    [entry] = moderator.get(f"/moderation/shelters/{slug}/history").json()
    assert (entry["action"], entry["moderator"], entry["reason"]) == (
        "shelter.approve",
        MODERATOR,
        None,
    )


def test_a_rejected_shelter_cannot_publish(client: TestClient, engine: Engine) -> None:
    member, slug = new_shelter(client)
    moderator = moderator_of(client, engine)

    assert (
        moderator.post(f"/moderation/shelters/{slug}/reject", json={"reason": REASON}).status_code
        == 204
    )
    publish = member.post(f"/shelters/{slug}/publish")
    assert (publish.status_code, publish.json()) == (403, {"detail": "Shelter rejected"})
    assert member.get("/auth/me").json()["shelter_status"] == "rejected"
    assert moderator.get("/moderation/queue").json()["shelters"] == []
    assert events(engine) == [("shelter.reject", "shelter", MODERATOR)]
    [entry] = moderator.get(f"/moderation/shelters/{slug}/history").json()
    assert (entry["action"], entry["reason"]) == ("shelter.reject", REASON)


@pytest.mark.parametrize(
    "body", [None, {}, {"reason": ""}, {"reason": " \n "}, {"reason": "x" * 501}]
)
@pytest.mark.parametrize("kind", ["shelters", "campaigns"])
def test_a_rejection_without_a_reason_changes_nothing(
    client: TestClient, engine: Engine, body: object, kind: str
) -> None:
    _, slug = new_shelter(client)
    target = slug if kind == "shelters" else "gebu-dental-care"
    moderator = moderator_of(client, engine)
    before = state(engine)

    response = moderator.post(f"/moderation/{kind}/{target}/reject", json=body)

    assert response.status_code == 422
    [error] = response.json()["detail"]
    assert error["loc"] in (["body"], ["body", "reason"])
    assert state(engine) == before


def test_a_reason_of_500_characters_is_kept(client: TestClient, engine: Engine) -> None:
    _, slug = new_shelter(client)
    moderator = moderator_of(client, engine)
    reason = "é" * 500

    assert (
        moderator.post(
            f"/moderation/shelters/{slug}/reject", json={"reason": f" {reason} "}
        ).status_code
        == 204
    )
    assert moderator.get(f"/moderation/shelters/{slug}/history").json()[0]["reason"] == reason


def test_a_decision_is_only_for_a_shelter_in_the_queue(client: TestClient, engine: Engine) -> None:
    _, slug = new_shelter(client)
    moderator = moderator_of(client, engine)
    assert moderator.post(f"/moderation/shelters/{slug}/approve").status_code == 204
    before = state(engine)

    for shelter, status in (
        (slug, 409),
        ("paws-haven-kl", 409),
        ("no-such-shelter", 404),
        ("a%00b", 404),
    ):
        for action, body in (("approve", None), ("reject", {"reason": REASON})):
            response = moderator.post(f"/moderation/shelters/{shelter}/{action}", json=body)
            assert response.status_code == status, (shelter, action)
        assert moderator.get(f"/moderation/shelters/{shelter}/history").status_code in (200, 404)
    assert state(engine) == before
    assert moderator.get("/moderation/shelters/no-such-shelter/history").status_code == 404
