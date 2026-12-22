"""B-33: malicious text in the public endpoints (no login). The API refuses it with a clear 4xx,
or keeps it exactly. No other data changes, and the API never gives 500.
"""

import uuid

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine

from tests.api.malicious import ALL, HEADER, KEPT, LARGE, REFUSED, URL, diff, refused, seg, snapshot
from tests.api.moderation import moderator_of

CAMPAIGN = "bella-leg-surgery"  # A published seed campaign.


def donate(client: TestClient, campaign: str, key: str | None = None) -> Response:
    headers = {"Idempotency-Key": key or str(uuid.uuid4())}
    return client.post("/donations", json={"campaign_id": campaign, "amount": 20}, headers=headers)


@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_a_donation_refuses_a_malicious_campaign_id(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    refused(donate(client, value), 422 if value is LARGE else 404)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", HEADER.values(), ids=HEADER.keys())
def test_a_donation_refuses_a_malicious_idempotency_key(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    refused(donate(client, CAMPAIGN, value), 422)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_a_sponsorship_refuses_a_malicious_campaign_id(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)
    body = {"campaign_ids": [CAMPAIGN, value], "amount": 200}

    response = client.post(
        "/sponsorships", json=body, headers={"Idempotency-Key": str(uuid.uuid4())}
    )

    refused(response, 422 if value is LARGE else 404)
    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", HEADER.values(), ids=HEADER.keys())
def test_a_sponsorship_refuses_a_malicious_idempotency_key(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)
    body = {"campaign_ids": [CAMPAIGN], "amount": 200}

    refused(client.post("/sponsorships", json=body, headers={"Idempotency-Key": value}), 422)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", KEPT.values(), ids=KEPT.keys())
def test_a_report_keeps_a_malicious_note(client: TestClient, engine: Engine, value: str) -> None:
    before = snapshot(engine)

    response = client.post(
        f"/campaigns/{CAMPAIGN}/reports", json={"reason": "other", "note": value}
    )

    assert response.status_code == 204, response.text
    assert diff(before, snapshot(engine)) == {"campaign_reports": "+1"}
    queue = moderator_of(client, engine).get("/moderation/queue").json()
    item = next(c for c in queue["reported"] if c["id"] == CAMPAIGN)
    assert [r["note"] for r in item["reports"]] == [value]


@pytest.mark.parametrize("value", REFUSED.values(), ids=REFUSED.keys())
def test_a_report_refuses_a_nul_or_large_note(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    response = client.post(
        f"/campaigns/{CAMPAIGN}/reports", json={"reason": "other", "note": value}
    )

    refused(response, 422)
    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", ALL.values(), ids=ALL.keys())
def test_a_report_refuses_a_malicious_reason(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    refused(client.post(f"/campaigns/{CAMPAIGN}/reports", json={"reason": value}), 422)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", URL.values(), ids=URL.keys())
def test_a_report_refuses_a_malicious_campaign_id(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    refused(client.post(f"/campaigns/{seg(value)}/reports", json={"reason": "other"}), 404)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", URL.values(), ids=URL.keys())
def test_the_search_finds_no_campaign_for_malicious_text(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    response = client.get("/campaigns", params={"q": value})

    assert response.status_code == 200
    assert response.json() == []
    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("name", ["locale", "species", "location", "cause"])
@pytest.mark.parametrize("value", URL.values(), ids=URL.keys())
def test_the_browse_filters_refuse_malicious_text(
    client: TestClient, engine: Engine, name: str, value: str
) -> None:
    before = snapshot(engine)

    refused(client.get("/campaigns", params={name: value}), 422)

    assert diff(before, snapshot(engine)) == {}


@pytest.mark.parametrize("value", URL.values(), ids=URL.keys())
def test_a_campaign_page_refuses_a_malicious_id(
    client: TestClient, engine: Engine, value: str
) -> None:
    before = snapshot(engine)

    refused(client.get(f"/campaigns/{seg(value)}"), 404)

    assert diff(before, snapshot(engine)) == {}
