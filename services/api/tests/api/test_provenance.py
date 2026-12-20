"""B-32 criteria 2 and 3: a member of the shelter and the moderator see the provenance of a
campaign, oldest first. Nobody else sees it.
"""

from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.auth.scope import DEMO_SHELTER
from tests.api.login import client_of
from tests.api.moderation import moderator_of
from tests.api.provenance import drafted_and_rejected, ids, provenance_of
from tests.api.shelter_campaigns import SHELTER, member
from tests.api.updates import CAMPAIGN, post_update


def test_the_member_and_the_moderator_see_the_same_provenance(
    client: TestClient, engine: Engine
) -> None:
    staff, moderator = member(client, engine), moderator_of(client, engine)
    campaign = drafted_and_rejected(staff, moderator, engine)
    member_id, moderator_id = ids(engine)
    own = provenance_of(staff, campaign)
    assert own.status_code == 200, own.text
    entries = own.json()
    assert [(e["type"], e["status"], e["model_version"]) for e in entries] == [
        ("ai_draft", "succeeded", "test-model-1"),
        ("revision_approval", "approved", None),
        ("moderator_decision", "rejected", None),
    ]
    assert [e["approved_by"] for e in entries] == [
        None,
        {"role": "member", "id": member_id},
        {"role": "moderator", "id": moderator_id},
    ]
    assert [e["at"] for e in entries] == sorted(e["at"] for e in entries)
    assert provenance_of(moderator, campaign, None).json() == entries


def test_an_approved_update_is_in_the_provenance(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    assert provenance_of(staff, CAMPAIGN).json() == []
    assert post_update(staff, SHELTER, CAMPAIGN).status_code == 201
    entries = provenance_of(staff, CAMPAIGN).json()
    assert [(e["type"], e["status"], e["approved_by"]["role"]) for e in entries] == [
        ("update_approval", "approved", "member")
    ]


def test_a_visitor_without_login_gets_no_provenance(client: TestClient, engine: Engine) -> None:
    login = (401, {"detail": "Login required"})
    for shelter, campaign in [(SHELTER, CAMPAIGN), (DEMO_SHELTER, "milo-vaccines")]:
        response = provenance_of(client, campaign, shelter)
        assert (response.status_code, response.json()) == login
    response = provenance_of(client, CAMPAIGN, None)
    assert (response.status_code, response.json()) == login


def test_an_unknown_campaign_gives_404(client: TestClient, engine: Engine) -> None:
    moderator = moderator_of(client, engine)
    for campaign in ["no-such-campaign", "a%00b"]:
        assert provenance_of(moderator, campaign, None).status_code == 404
    assert provenance_of(client_of(client, engine, SHELTER), "no-such-campaign").status_code == 404
