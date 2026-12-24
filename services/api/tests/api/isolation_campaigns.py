"""The isolation checks of the campaign endpoints of a shelter (B-22 criterion 4, #2129).

Each seed shelter makes one campaign. Then each member and the moderator try each other shelter
and each other campaign. A refused change changes nothing. Only the demo shelter is open to read.
"""

from collections.abc import Callable

from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine

from app.auth.scope import DEMO_SHELTER
from tests.api.login import client_of
from tests.api.shelter_campaigns import FACTS, PARTS, counts, create, path, status_of
from tests.api.test_shelter_donations_tenant import SHELTERS

NO_ACCESS = (403, {"detail": "No access to this shelter"})
NOT_FOUND = (404, {"detail": "Campaign not found"})
Call = Callable[[TestClient, str, str], Response]


def world(
    client: TestClient, engine: Engine
) -> tuple[dict[str | None, TestClient], dict[str, str]]:
    """A member of each seed shelter and the moderator (None), and the campaign of each shelter."""
    members: dict[str | None, TestClient] = {s: client_of(client, engine, s) for s in SHELTERS}
    campaigns = {s: create(members[s], s)["id"] for s in SHELTERS}
    members[None] = client_of(client, engine, None)
    return members, campaigns


def answer(response: Response) -> tuple[int, object]:
    return response.status_code, response.json()


def write_check(call: Call, own: int) -> Callable[[TestClient, Engine], None]:
    """Each change of another shelter or of a campaign of another shelter is refused."""

    def check(client: TestClient, engine: Engine) -> None:
        members, campaigns = world(client, engine)
        before = counts(engine)
        for member_of, member in members.items():
            for shelter in SHELTERS:
                for owner, campaign in campaigns.items():
                    if member_of == shelter == owner:
                        continue
                    expected = NOT_FOUND if member_of == shelter else NO_ACCESS
                    assert answer(call(member, shelter, campaign)) == expected
        assert counts(engine) == before
        assert {status_of(engine, c) for c in campaigns.values()} == {"draft"}
        for shelter, campaign in campaigns.items():
            assert call(members[shelter], shelter, campaign).status_code == own

    return check


def read_check(client: TestClient, engine: Engine) -> None:
    """A member reads only its own campaigns. Everyone can read the demo shelter."""
    members, campaigns = world(client, engine)
    for member_of, member in members.items():
        for shelter in SHELTERS:
            listed = member.get(f"/shelters/{shelter}/campaigns")
            if shelter not in (member_of, DEMO_SHELTER):
                assert answer(listed) == NO_ACCESS
                continue
            assert [c["id"] for c in listed.json()] == [campaigns[shelter]]
            for owner, campaign in campaigns.items():
                one = member.get(path(campaign, shelter))
                if owner == shelter:
                    assert one.json()["id"] == campaign
                else:
                    assert answer(one) == NOT_FOUND


def new_campaign(member: TestClient, shelter: str) -> Response:
    return member.post(f"/shelters/{shelter}/campaigns", json={"locale": "en", "facts": FACTS})


def new_campaign_check(client: TestClient, engine: Engine) -> None:
    """A member makes a campaign only for its own shelter."""
    members, _ = world(client, engine)
    before = counts(engine)
    for member_of, member in members.items():
        for shelter in SHELTERS:
            if shelter != member_of:
                assert answer(new_campaign(member, shelter)) == NO_ACCESS
    assert counts(engine) == before


def draft_read_check(client: TestClient, engine: Engine) -> None:
    """A member reads only the AI draft state of its own campaigns (B-28)."""
    members, campaigns = world(client, engine)
    for shelter, campaign in campaigns.items():
        assert members[shelter].post(path(campaign, shelter, "/draft")).status_code == 200
    for member_of, member in members.items():
        for shelter in SHELTERS:
            for owner, campaign in campaigns.items():
                response = member.get(path(campaign, shelter, "/draft"))
                if shelter not in (member_of, DEMO_SHELTER):
                    assert answer(response) == NO_ACCESS
                elif owner != shelter:
                    assert answer(response) == NOT_FOUND
                else:
                    assert response.json()["state"] == "in_progress"


CAMPAIGN_CHECKS = {
    "GET /shelters/{shelter_id}/campaigns": read_check,
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}": read_check,
    "POST /shelters/{shelter_id}/campaigns": new_campaign_check,
    "POST /shelters/{shelter_id}/campaigns/{campaign_id}/revisions": write_check(
        lambda m, s, c: m.post(path(c, s, "/revisions"), json={"parts": PARTS}), 201
    ),
    "POST /shelters/{shelter_id}/campaigns/{campaign_id}/publish": write_check(
        # The own campaign has no photo, so the scope lets it through to the 422 of B-66.
        lambda m, s, c: m.post(path(c, s, "/publish"), json={"revision": 1}),
        422,
    ),
    "GET /shelters/{shelter_id}/campaigns/{campaign_id}/draft": draft_read_check,
    "POST /shelters/{shelter_id}/campaigns/{campaign_id}/draft": write_check(
        lambda m, s, c: m.post(path(c, s, "/draft")), 200
    ),
}
