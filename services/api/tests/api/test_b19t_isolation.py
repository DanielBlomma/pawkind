"""B-19 criterion 2 (tester): a member of shelter A cannot read or change data of shelter B."""

from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app.db.models import LoginSession
from tests.api.login import client_of
from tests.api.test_shelter_donations_tenant import OWNER

MEMBER_A = "selangor-stray-care"
OTHERS = sorted({shelter for shelter in OWNER.values()} - {MEMBER_A, "paws-haven-kl"})
CHANGES = ("POST", "PUT", "PATCH", "DELETE")
NO_ACCESS = {"detail": "No access to this shelter"}


def paths_of(shelter: str) -> list[str]:
    """The donation lists of each campaign, in the path of the shelter."""
    return [f"/shelters/{shelter}/campaigns/{campaign}/donations" for campaign in OWNER]


def test_a_member_of_a_reads_and_changes_no_data_of_another_shelter(
    client: TestClient, engine: Engine
) -> None:
    assert OTHERS == ["island-animal-rescue", "johor-furry-friends"]
    member = client_of(client, engine, MEMBER_A)
    for path in [path for shelter in OTHERS for path in paths_of(shelter)]:
        response = member.get(path)
        assert (response.status_code, response.json()) == (403, NO_ACCESS), path
        for method in CHANGES:
            changed = member.request(method, path, json={"amount": 1})
            assert changed.status_code in (403, 405), (method, path)
            assert "donations" not in changed.text and "raised" not in changed.text
    for shelter in [*OTHERS, "paws-haven-kl"]:
        response = member.post(f"/shelters/{shelter}/publish")
        assert (response.status_code, response.json()) == (403, NO_ACCESS), shelter


def test_the_moderator_reads_no_data_of_a_shelter(client: TestClient, engine: Engine) -> None:
    moderator = client_of(client, engine, None)
    for shelter in [MEMBER_A, *OTHERS]:
        for path in paths_of(shelter):
            assert moderator.get(path).status_code == 403, path
        assert moderator.post(f"/shelters/{shelter}/publish").status_code == 403, shelter


@pytest.mark.parametrize("end", ["logout", "expired"])
def test_an_ended_session_reads_no_data_of_its_own_shelter(
    client: TestClient, engine: Engine, end: str
) -> None:
    member = client_of(client, engine, MEMBER_A)
    own = f"/shelters/{MEMBER_A}/campaigns/bella-leg-surgery/donations"
    assert member.get(own).status_code == 200
    token = member.cookies["pawkind_session"]
    if end == "logout":
        assert member.post("/auth/logout").status_code == 204
    else:
        with Session(engine) as session, session.begin():
            past = datetime.now(UTC) - timedelta(seconds=1)
            session.execute(update(LoginSession).values(expires_at=past))
    old = TestClient(client.app, base_url=str(client.base_url), cookies={"pawkind_session": token})
    publish = old.post(f"/shelters/{MEMBER_A}/publish").status_code
    assert (old.get(own).status_code, old.get("/auth/me").status_code, publish) == (401, 401, 401)
