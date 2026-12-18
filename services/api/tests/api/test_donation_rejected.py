"""Criterion 4 of B-21: the API rejects a wrong amount. A rejected request makes no record."""

import re
from decimal import Decimal
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.donations.schemas import AMOUNT_MAX, AMOUNT_MIN
from app.main import app
from tests.api.donations import donate, new_records
from tests.conftest import API_DIR

WEB_LIMITS = API_DIR.parents[1] / "apps/web/lib/donation.ts"


@pytest.mark.parametrize(
    "amount",
    [0, -1, -25, 4.99, 10000.01, 1e9, 5.001, "abc", "", "25", "25.00", "2.5e1", None, True]
    + [False, [25], {"rm": 25}],
)
def test_a_wrong_amount_gives_422_and_no_record(
    client: TestClient, engine: Engine, amount: Any
) -> None:
    response = donate(client, amount=amount)

    assert response.status_code == 422, response.text
    assert response.json()["detail"][0]["loc"] == ["body", "amount"]
    assert new_records(engine) == 0


@pytest.mark.parametrize("amount", ["NaN", "Infinity", "-Infinity", "1e400"])
def test_a_number_that_is_not_finite_gives_422_and_no_record(
    client: TestClient, engine: Engine, amount: str
) -> None:
    body = f'{{"campaign_id": "milo-vaccines", "amount": {amount}}}'
    headers = {"Idempotency-Key": "8d1c1c3e-5c55-4a0c-9d55-0e7a3c1f0b21"}
    headers["Content-Type"] = "application/json"
    response = client.post("/donations", content=body, headers=headers)

    assert response.status_code == 422, response.text
    assert new_records(engine) == 0


@pytest.mark.parametrize("amount", [5, 10000, 25.5])
def test_an_amount_in_the_limits_makes_a_record(client: TestClient, amount: float) -> None:
    assert donate(client, amount=amount).json()["amount"] == amount


@pytest.mark.parametrize(
    "slug", ["no-such-campaign", "tompok-skin-treatment", "gebu-dental-care", "milo\x00", ""]
)
def test_an_unknown_draft_or_in_review_campaign_gives_404_and_no_record(
    client: TestClient, engine: Engine, slug: str
) -> None:
    response = donate(client, campaign_id=slug)

    assert response.status_code == 404
    assert response.json() == {"detail": "Campaign not found"}
    assert new_records(engine) == 0


@pytest.mark.parametrize("key", ["", "not-a-uuid", "x" * 200])
def test_a_missing_or_wrong_key_gives_422(client: TestClient, engine: Engine, key: str) -> None:
    headers = {"Idempotency-Key": key} if key else {}
    body = {"campaign_id": "milo-vaccines", "amount": 25}
    response = client.post("/donations", json=body, headers=headers)

    assert response.status_code == 422
    assert new_records(engine) == 0


def test_an_extra_field_gives_422(client: TestClient, engine: Engine) -> None:
    assert donate(client, donor_name="Demo").status_code == 422
    assert new_records(engine) == 0


def test_the_schema_describes_the_amount_as_a_number_in_the_limits() -> None:
    amount = app.openapi()["components"]["schemas"]["DonationIn"]["properties"]["amount"]

    assert (amount["type"], amount["minimum"], amount["maximum"]) == ("number", 5, 10000)


def test_the_limits_are_the_same_as_amount_limits_of_the_web_app() -> None:
    text = WEB_LIMITS.read_text(encoding="utf-8")
    found = re.search(r"amountLimits = \{ min: ([\d_]+), max: ([\d_]+) \}", text)

    assert found is not None
    assert (AMOUNT_MIN, AMOUNT_MAX) == (Decimal(found[1]), Decimal(found[2].replace("_", "")))
