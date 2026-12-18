"""B-31: a wrong sponsorship gives an error and makes no record."""

import re
from decimal import Decimal
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.main import app
from app.sponsorships.schemas import SPONSOR_MAX, SPONSOR_MIN
from tests.api.sponsorships import TWO, records, sponsor
from tests.conftest import API_DIR

WEB_LIMITS = API_DIR.parents[1] / "apps/web/lib/sponsorshipChoice.ts"


@pytest.mark.parametrize(
    "amount",
    [0, -100, 99.99, 50000.01, 1e9, 100.001, "500", "", None, True, [500], {"rm": 500}],
)
def test_a_wrong_amount_gives_422_and_no_record(
    client: TestClient, engine: Engine, amount: Any
) -> None:
    response = sponsor(client, amount=amount)

    assert response.status_code == 422, response.text
    assert response.json()["detail"][0]["loc"] == ["body", "amount"]
    assert records(engine) == 0


@pytest.mark.parametrize("amount", [100, 50000, 333.33])
def test_an_amount_in_the_limits_makes_a_record(client: TestClient, amount: float) -> None:
    assert sponsor(client, amount=amount).json()["amount"] == amount


@pytest.mark.parametrize(
    "ids",
    [[], [TWO[0], TWO[0]], "milo-vaccines", [7], ["x" * 101], ["milo-vaccines"] * 51, None],
)
def test_a_wrong_campaign_list_gives_422_and_no_record(
    client: TestClient, engine: Engine, ids: Any
) -> None:
    response = sponsor(client, campaign_ids=ids)

    assert response.status_code == 422, response.text
    assert response.json()["detail"][0]["loc"][:2] == ["body", "campaign_ids"]
    assert records(engine) == 0


@pytest.mark.parametrize(
    "slug", ["no-such-campaign", "tompok-skin-treatment", "gebu-dental-care", "milo\x00", ""]
)
def test_an_unknown_draft_or_in_review_campaign_gives_404_and_no_record(
    client: TestClient, engine: Engine, slug: str
) -> None:
    response = sponsor(client, campaign_ids=[TWO[0], slug])

    assert response.status_code == 404
    assert response.json() == {"detail": "Campaign not found"}
    assert records(engine) == 0


@pytest.mark.parametrize("key", ["", "not-a-uuid", "x" * 200])
def test_a_missing_or_wrong_key_gives_422(client: TestClient, engine: Engine, key: str) -> None:
    headers = {"Idempotency-Key": key} if key else {}
    body = {"campaign_ids": TWO, "amount": 500}
    response = client.post("/sponsorships", json=body, headers=headers)

    assert response.status_code == 422
    assert records(engine) == 0


@pytest.mark.parametrize("field", ["company_name", "card_number", "message"])
def test_an_extra_field_gives_422(client: TestClient, engine: Engine, field: str) -> None:
    assert sponsor(client, **{field: "Demo"}).status_code == 422
    assert records(engine) == 0


def test_the_schema_describes_the_amount_as_a_number_in_the_limits() -> None:
    schema = app.openapi()["components"]["schemas"]["SponsorshipIn"]["properties"]["amount"]

    assert (schema["type"], schema["minimum"], schema["maximum"]) == ("number", 100, 50000)


def test_the_limits_are_the_same_as_sponsorship_limits_of_the_web_app() -> None:
    text = WEB_LIMITS.read_text(encoding="utf-8")
    found = re.search(r"sponsorshipLimits = \{ min: ([\d_]+), max: ([\d_]+) \}", text)

    assert found is not None
    assert (SPONSOR_MIN, SPONSOR_MAX) == (Decimal(found[1]), Decimal(found[2].replace("_", "")))
