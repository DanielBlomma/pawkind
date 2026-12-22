"""B-33: malicious text in the campaign endpoints of a shelter member. The API refuses it with a
clear 4xx, or keeps it exactly. No other data changes, and the API never gives 500.
"""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.malicious import ALL, KEPT, REFUSED, URL, diff, refused, seg, snapshot
from tests.api.shelter_campaigns import FACTS, PARTS, SHELTER, create, member, path
from tests.api.updates import CAMPAIGN, post_update, public_updates

TEXT_FACTS = ["animal_name", "age", "care_need"]
NEW = {"animals": "+1", "campaigns": "+1", "evidence": "+1", "campaign_revisions": "+1"}
NEW_WITH_PARTS = {**NEW, "campaign_revisions": "+2", "audit_events": "+2"}


@pytest.fixture
def staff(client: TestClient, engine: Engine) -> TestClient:
    return member(client, engine)


def post_new(staff: TestClient, **body: Any) -> Any:
    return staff.post(
        f"/shelters/{SHELTER}/campaigns", json={"locale": "en", "facts": FACTS, **body}
    )


def facts_with(field: str, value: str) -> dict[str, Any]:
    if field == "evidence_name":
        return {**FACTS, "evidence": {**FACTS["evidence"], "name": value}}
    if field == "evidence_type":
        return {**FACTS, "evidence": {**FACTS["evidence"], "type": value}}
    return {**FACTS, field: value}


def stored(staff: TestClient, campaign: str) -> Any:
    response = staff.get(path(campaign))
    assert response.status_code == 200
    return response.json()


@pytest.mark.parametrize("field", [*TEXT_FACTS, "evidence_name"])
@pytest.mark.parametrize("value", KEPT.values(), ids=KEPT.keys())
def test_a_new_campaign_keeps_a_malicious_fact(
    staff: TestClient, engine: Engine, field: str, value: str
) -> None:
    before = snapshot(engine)

    response = post_new(staff, facts=facts_with(field, value))

    assert response.status_code == 201, response.text
    assert diff(before, snapshot(engine)) == {**NEW, "audit_events": "+1"}
    facts = stored(staff, response.json()["id"])["facts"]
    assert (facts["evidence"]["name"] if field == "evidence_name" else facts[field]) == value


@pytest.mark.parametrize("field", [*TEXT_FACTS, "evidence_name", "evidence_type"])
@pytest.mark.parametrize("value", REFUSED.values(), ids=REFUSED.keys())
def test_a_new_campaign_refuses_a_nul_or_large_fact(
    staff: TestClient, engine: Engine, field: str, value: str
) -> None:
    before = snapshot(engine)

    refused(post_new(staff, facts=facts_with(field, value)), 422)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("field", ["evidence_type", "species", "locale", "photo_sha256"])
@pytest.mark.parametrize("value", KEPT.values(), ids=KEPT.keys())
def test_a_new_campaign_refuses_malicious_text_in_a_fixed_field(
    staff: TestClient, engine: Engine, field: str, value: str
) -> None:
    before = snapshot(engine)
    if field in ("locale", "photo_sha256"):
        response = post_new(staff, **{field: value})
    else:
        response = post_new(staff, facts=facts_with(field, value))

    refused(response, 422)
    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("part", ["title", "story", "need"])
@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_a_new_campaign_with_malicious_parts(
    staff: TestClient, engine: Engine, part: str, value: str
) -> None:
    before = snapshot(engine)

    response = post_new(staff, parts={**PARTS, part: value})

    if value in REFUSED.values():
        refused(response, 422)
        assert diff(before, snapshot(engine)) == {}
        return
    assert response.status_code == 201, response.text
    assert diff(before, snapshot(engine)) == NEW_WITH_PARTS
    assert stored(staff, response.json()["id"])["revision"]["parts"][part] == value


@pytest.mark.parametrize("part", ["title", "story", "need"])
@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_a_revision_with_malicious_parts(
    staff: TestClient, engine: Engine, part: str, value: str
) -> None:
    campaign = create(staff)["id"]
    before = snapshot(engine)

    response = staff.post(path(campaign, end="/revisions"), json={"parts": {**PARTS, part: value}})

    if value in REFUSED.values():
        refused(response, 422)
        assert diff(before, snapshot(engine)) == {}
        return
    assert response.status_code == 201, response.text
    changes = {"campaigns": "~1", "campaign_revisions": "+1", "audit_events": "+1"}
    assert diff(before, snapshot(engine)) == changes
    assert stored(staff, campaign)["revision"]["parts"][part] == value


@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_a_progress_update_with_malicious_text(
    client: TestClient, staff: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    response = post_update(staff, SHELTER, CAMPAIGN, text=value)

    if value in REFUSED.values():
        refused(response, 422)
        assert diff(before, snapshot(engine)) == {}
        return
    assert response.status_code == 201, response.text
    assert diff(before, snapshot(engine)) == {"progress_updates": "+1", "audit_events": "+1"}
    assert public_updates(client, CAMPAIGN)[0]["text"]["en"] == value


@pytest.mark.parametrize("value", KEPT.values(), ids=KEPT.keys())
def test_a_progress_update_refuses_a_malicious_locale(
    staff: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    refused(post_update(staff, SHELTER, CAMPAIGN, locale=value), 422)

    assert diff(before, snapshot(engine)) == {}


# Each shelter endpoint with a campaign id in the path, and a valid body.
CAMPAIGN_ROUTES = [
    ("GET", "", None),
    ("POST", "/revisions", {"parts": PARTS}),
    ("POST", "/publish", {"revision": 1}),
    ("POST", "/updates", {"locale": "en", "text": "An update.", "approved": True}),
    ("POST", "/draft", None),
    ("GET", "/draft", None),
    ("GET", "/donations", None),
    ("GET", "/provenance", None),
]


@pytest.mark.parametrize("method, end, body", CAMPAIGN_ROUTES)
@pytest.mark.parametrize("value", URL.values(), ids=URL.keys())
def test_a_malicious_campaign_id_in_the_path(
    staff: TestClient, engine: Engine, method: str, end: str, body: Any, value: str
) -> None:
    before = snapshot(engine)

    response = staff.request(method, path(seg(value), end=end), json=body)

    refused(response, 404)
    assert diff(before, snapshot(engine)) == {}


SHELTER_ROUTES = [
    ("GET", "/campaigns", None),
    ("POST", "/campaigns", {"locale": "en", "facts": FACTS}),
    ("POST", "/publish", None),
    *(
        (method, f"/campaigns/bella-leg-surgery{end}", body)
        for method, end, body in CAMPAIGN_ROUTES
    ),
]


@pytest.mark.parametrize("method, end, body", SHELTER_ROUTES)
@pytest.mark.parametrize("value", URL.values(), ids=URL.keys())
def test_a_malicious_shelter_id_in_the_path(
    staff: TestClient, engine: Engine, method: str, end: str, body: Any, value: str
) -> None:
    before = snapshot(engine)

    response = staff.request(method, f"/shelters/{seg(value)}{end}", json=body)

    # The server decodes %2F before it finds the route, so a / in the value gives no route.
    refused(response, 404 if "/" in value else 403)
    assert diff(before, snapshot(engine)) == {}
