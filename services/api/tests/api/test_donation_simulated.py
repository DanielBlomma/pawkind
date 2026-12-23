"""Criterion 3 of B-21: each receipt and each API response marks the donation as simulated."""

import uuid
from datetime import datetime
from typing import Any

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from jsonschema import Draft202012Validator, FormatChecker

from app.main import app
from tests.api.donations import donate

SPEC: dict[str, Any] = app.openapi()
POST = SPEC["paths"]["/donations"]["post"]


def assert_agrees_with_the_schema(response: Response) -> None:
    documented = POST["responses"]
    assert str(response.status_code) in documented, response.status_code
    content = documented[str(response.status_code)]["content"]["application/json"]
    schema = {**content["schema"], "components": SPEC["components"]}
    Draft202012Validator(schema, format_checker=FormatChecker()).validate(response.json())


def test_the_receipt_has_the_reference_campaign_amount_date_and_simulated(
    client: TestClient,
) -> None:
    key = uuid.uuid4()
    for response in [donate(client, key=key, amount=50), donate(client, key=key, amount=50)]:
        receipt = response.json()
        fields = {"reference", "campaign_id", "amount", "method", "created_at", "simulated"}
        assert set(receipt) == fields
        assert receipt["simulated"] is True
        assert receipt["method"] == "card"
        assert (receipt["campaign_id"], receipt["amount"]) == ("milo-vaccines", 50)
        assert uuid.UUID(receipt["reference"])
        assert datetime.fromisoformat(receipt["created_at"]).tzinfo is not None


def test_the_schema_makes_simulated_a_required_true(client: TestClient) -> None:
    receipt = SPEC["components"]["schemas"]["Receipt"]

    assert receipt["properties"]["simulated"]["const"] is True
    assert "simulated" in receipt["required"]
    assert receipt["additionalProperties"] is False


@pytest.mark.parametrize(
    "fields", [{}, {"campaign_id": "no-such-campaign"}, {"amount": 0}, {"amount": "abc"}]
)
def test_each_answer_agrees_with_the_schema(client: TestClient, fields: dict[str, Any]) -> None:
    assert_agrees_with_the_schema(donate(client, **fields))


def test_the_schema_describes_the_key_the_request_and_the_errors() -> None:
    header, cookie = POST["parameters"]
    body = POST["requestBody"]["content"]["application/json"]["schema"]["$ref"]

    assert (header["name"], header["in"], header["required"]) == ("Idempotency-Key", "header", True)
    assert header["schema"]["format"] == "uuid"
    # B-119: the optional session cookie of a donor account. A donation needs no login.
    assert (cookie["name"], cookie["in"], cookie.get("required", False)) == (
        "pawkind_session",
        "cookie",
        False,
    )
    assert body == "#/components/schemas/DonationIn"
    assert {"201", "404", "409", "422"} <= set(POST["responses"])
