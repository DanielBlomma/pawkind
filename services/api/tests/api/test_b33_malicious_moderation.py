"""B-33: malicious text in the moderator endpoints. The API refuses it with a clear 4xx, or keeps
it exactly. No other data changes, and the API never gives 500.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.malicious import ALL, REFUSED, URL, diff, refused, seg, snapshot
from tests.api.moderation import moderator_of
from tests.api.signup import new_shelter

IN_REVIEW = "gebu-dental-care"  # The seed campaign in review.
DECIDED = {"audit_events": "+1", "decision_reasons": "+1"}


@pytest.fixture
def moderator(client: TestClient, engine: Engine) -> TestClient:
    return moderator_of(client, engine)


@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_a_campaign_rejection_with_a_malicious_reason(
    moderator: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    response = moderator.post(f"/moderation/campaigns/{IN_REVIEW}/reject", json={"reason": value})

    if value in REFUSED.values():
        refused(response, 422)
        assert diff(before, snapshot(engine)) == {}
        return
    assert response.status_code == 204, response.text
    assert diff(before, snapshot(engine)) == {**DECIDED, "campaigns": "~1"}
    history = moderator.get(f"/moderation/campaigns/{IN_REVIEW}/history").json()
    assert [entry["reason"] for entry in history] == [value]


@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_a_shelter_rejection_with_a_malicious_reason(
    client: TestClient, moderator: TestClient, engine: Engine, value: str
) -> None:
    staff, shelter = new_shelter(client)
    before = snapshot(engine)

    response = moderator.post(f"/moderation/shelters/{shelter}/reject", json={"reason": value})

    if value in REFUSED.values():
        refused(response, 422)
        assert diff(before, snapshot(engine)) == {}
        return
    assert response.status_code == 204, response.text
    assert diff(before, snapshot(engine)) == {**DECIDED, "shelters": "~1"}
    assert staff.get("/auth/me").json()["shelter_reason"] == value


ROUTES = [
    ("POST", "/moderation/shelters/{}/approve", None),
    ("POST", "/moderation/shelters/{}/reject", {"reason": "No."}),
    ("GET", "/moderation/shelters/{}/history", None),
    ("POST", "/moderation/campaigns/{}/approve", None),
    ("POST", "/moderation/campaigns/{}/reject", {"reason": "No."}),
    ("GET", "/moderation/campaigns/{}/history", None),
    ("GET", "/moderation/campaigns/{}/provenance", None),
]


@pytest.mark.parametrize("method, route, body", ROUTES)
@pytest.mark.parametrize("value", URL.values(), ids=URL.keys())
def test_a_malicious_id_in_a_moderator_path(
    moderator: TestClient, engine: Engine, method: str, route: str, body: object, value: str
) -> None:
    before = snapshot(engine)

    refused(moderator.request(method, route.format(seg(value)), json=body), 404)

    assert diff(before, snapshot(engine)) == {}
