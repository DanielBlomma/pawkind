"""B-22: without login, the API changes no campaign and reads only the demo shelter."""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.isolation_campaigns import answer, new_campaign
from tests.api.shelter_campaigns import PARTS, counts, create, member, path
from tests.api.test_shelter_donations_tenant import SHELTERS

LOGIN_REQUIRED = (401, {"detail": "Login required"})


def test_without_login_nothing_changes(client: TestClient, engine: Engine) -> None:
    campaigns = {s: create(member(client, engine, s), s)["id"] for s in SHELTERS}
    before = counts(engine)

    for shelter, campaign in campaigns.items():
        assert answer(new_campaign(client, shelter)) == LOGIN_REQUIRED
        edit = client.post(path(campaign, shelter, "/revisions"), json={"parts": PARTS})
        assert answer(edit) == LOGIN_REQUIRED
        publish = client.post(path(campaign, shelter, "/publish"), json={"revision": 1})
        assert answer(publish) == LOGIN_REQUIRED

    assert counts(engine) == before


def test_without_login_only_the_demo_shelter_can_be_read(
    client: TestClient, engine: Engine
) -> None:
    campaigns = {s: create(member(client, engine, s), s)["id"] for s in SHELTERS}

    for shelter, campaign in campaigns.items():
        listed = client.get(f"/shelters/{shelter}/campaigns")
        one = client.get(path(campaign, shelter))
        if shelter == "paws-haven-kl":
            assert [c["id"] for c in listed.json()] == [campaign]
            assert one.json()["id"] == campaign
        else:
            assert answer(listed) == LOGIN_REQUIRED
            assert answer(one) == LOGIN_REQUIRED


def test_a_seed_campaign_is_not_a_campaign_of_the_editor(client: TestClient) -> None:
    # The seed campaigns have no revision, so the list and the read do not show them.
    assert client.get("/shelters/paws-haven-kl/campaigns").json() == []
    assert answer(client.get(path("milo-vaccines", "paws-haven-kl"))) == (
        404,
        {"detail": "Campaign not found"},
    )
