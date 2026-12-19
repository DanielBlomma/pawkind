"""B-26: the shelter dashboard shows the reason of a rejection, so /auth/me gives it."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.login import PASSWORD, log_in
from tests.api.moderation import REASON, moderator_of
from tests.api.signup import EMAIL, new_shelter


def test_a_member_of_a_rejected_shelter_reads_the_reason(
    client: TestClient, engine: Engine
) -> None:
    member, slug = new_shelter(client)
    assert member.get("/auth/me").json()["shelter_reason"] is None
    moderator = moderator_of(client, engine)
    rejected = moderator.post(f"/moderation/shelters/{slug}/reject", json={"reason": REASON})
    assert rejected.status_code == 204

    me = member.get("/auth/me").json()
    assert (me["shelter_status"], me["shelter_reason"]) == ("rejected", REASON)
    login = log_in(TestClient(client.app, base_url=str(client.base_url)), EMAIL, PASSWORD)
    assert login.json()["shelter_reason"] == REASON


def test_an_approved_shelter_has_no_reason(client: TestClient, engine: Engine) -> None:
    member, slug = new_shelter(client)
    moderator = moderator_of(client, engine)
    assert moderator.post(f"/moderation/shelters/{slug}/approve").status_code == 204

    me = member.get("/auth/me").json()
    assert (me["shelter_status"], me["shelter_reason"]) == ("approved", None)
