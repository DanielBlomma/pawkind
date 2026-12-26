"""B-33 criterion 1: the shelter editor endpoints that receive the photo or the evidence data.

Each test proves the normal answer below the limit, and 429 with no new data above it.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.limits import WEB_SERVER, from_web, refused, set_limit
from tests.api.login import account, log_in
from tests.api.shelter_campaigns import FACTS, SHELTER, counts, create, edit, member, path
from tests.api.updates import CAMPAIGN, post_update, update_counts

NEW = {"locale": "en", "facts": FACTS}


def second_member(client: TestClient, engine: Engine) -> TestClient:
    """A new client, logged in as a second member of the same shelter."""
    other = TestClient(client.app, base_url=str(client.base_url))
    assert log_in(other, account(engine, SHELTER, "two@selangor.example")).status_code == 200
    return other


def test_a_new_campaign_above_the_member_limit_gets_429(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "campaign_new_member", 2, seconds=3600)
    staff = member(client, engine)
    create(staff), create(staff)
    before = counts(engine)

    response = staff.post(f"/shelters/{SHELTER}/campaigns", json=NEW)
    assert refused(response, longer_than=3500, at_most=3600)
    assert counts(engine) == before
    # The member limit is for one member: a second member of the shelter still makes a campaign.
    assert (
        second_member(client, engine).post(f"/shelters/{SHELTER}/campaigns", json=NEW).status_code
        == 201
    )


def test_the_member_limit_counts_the_member_from_each_address(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "campaign_new_member", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    staff = member(client, engine)
    url = f"/shelters/{SHELTER}/campaigns"
    first = staff.post(url, json=NEW, headers=from_web("203.0.113.1")).status_code
    second = staff.post(url, json=NEW, headers=from_web("203.0.113.2"))
    assert first == 201
    assert refused(second)


def test_the_address_limit_counts_all_members_of_one_address(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "campaign_new", 1)
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    url = f"/shelters/{SHELTER}/campaigns"
    one, two = member(client, engine), second_member(client, engine)
    first = one.post(url, json=NEW, headers=from_web("203.0.113.1")).status_code
    second = two.post(url, json=NEW, headers=from_web("203.0.113.1"))
    other = two.post(url, json=NEW, headers=from_web("203.0.113.2")).status_code
    assert first == 201
    assert refused(second)
    assert other == 201


def test_a_revision_above_the_limit_gets_429(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    set_limit(monkeypatch, "campaign_revision_member", 2)
    assert [edit(staff, campaign).status_code for _ in range(2)] == [201, 201]
    before = counts(engine)

    assert refused(edit(staff, campaign))
    assert counts(engine) == before
    assert staff.get(path(campaign)).json()["revision"]["number"] == 3


def test_an_update_above_the_limit_gets_429(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "campaign_write_member", 2)
    staff = member(client, engine)
    assert [post_update(staff, SHELTER, CAMPAIGN).status_code for _ in range(2)] == [201, 201]
    before = update_counts(engine)

    assert refused(post_update(staff, SHELTER, CAMPAIGN))
    assert update_counts(engine) == before


def test_the_revisions_of_the_automatic_save_do_not_stop_an_update(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    set_limit(monkeypatch, "campaign_revision_member", 1)
    set_limit(monkeypatch, "campaign_write_member", 1)
    assert edit(staff, campaign).status_code == 201
    assert refused(edit(staff, campaign))
    assert post_update(staff, SHELTER, CAMPAIGN).status_code == 201
    assert refused(post_update(staff, SHELTER, CAMPAIGN))
