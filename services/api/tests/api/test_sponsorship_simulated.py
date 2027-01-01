"""B-31: a sponsorship is simulated, keeps no personal data and does not change raised."""

import uuid
from datetime import datetime
from typing import Any

import pytest
from fastapi.testclient import TestClient
from jsonschema import Draft202012Validator, FormatChecker
from sqlalchemy import Engine, inspect

from app.main import app
from tests.api.sponsorships import TWO, sponsor

SPEC: dict[str, Any] = app.openapi()
POST = SPEC["paths"]["/sponsorships"]["post"]


def raised(client: TestClient) -> dict[str, float]:
    """The raised amount of each campaign in the list, and of the two campaigns in the detail."""
    listed = {c["id"]: c["raised"] for c in client.get("/campaigns").json()}
    details = {f"{slug}/detail": client.get(f"/campaigns/{slug}").json()["raised"] for slug in TWO}
    return listed | details


def test_a_sponsorship_does_not_change_the_public_raised_amount(client: TestClient) -> None:
    before = raised(client)

    assert sponsor(client, amount=50000).status_code == 201
    assert raised(client) == before


def test_the_answer_has_the_reference_campaigns_amount_date_and_simulated(
    client: TestClient,
) -> None:
    body = sponsor(client).json()

    assert set(body) == {"reference", "campaign_ids", "amount", "created_at", "simulated"}
    assert (body["campaign_ids"], body["amount"], body["simulated"]) == (TWO, 500, True)
    assert uuid.UUID(body["reference"])
    assert datetime.fromisoformat(body["created_at"]).tzinfo is not None


@pytest.mark.parametrize("fields", [{}, {"campaign_ids": ["none"]}, {"amount": 1}])
def test_each_answer_agrees_with_the_schema(client: TestClient, fields: dict[str, Any]) -> None:
    response = sponsor(client, **fields)
    content = POST["responses"][str(response.status_code)]["content"]["application/json"]
    schema = {**content["schema"], "components": SPEC["components"]}
    Draft202012Validator(schema, format_checker=FormatChecker()).validate(response.json())


def test_the_schema_makes_simulated_a_required_true() -> None:
    schema = SPEC["components"]["schemas"]["Sponsorship"]

    assert schema["properties"]["simulated"]["const"] is True
    assert "simulated" in schema["required"]
    assert {"201", "404", "409", "422"} <= set(POST["responses"])


def test_the_operation_says_that_the_api_records_the_total_and_the_campaign_ids() -> None:
    assert " ".join(POST["description"].split()).startswith(
        "Record the total amount and the campaign IDs of one simulated sponsorship. "
        "The API does not split the amount. "
        "No money moves, and the raised amounts do not change."
    )


def test_the_request_schema_agrees_with_the_operation() -> None:
    ref = POST["requestBody"]["content"]["application/json"]["schema"]["$ref"]

    assert SPEC["components"]["schemas"][ref.rsplit("/", 1)[1]]["description"] == (
        "The total amount and the campaign IDs to record. No company name, no card data."
    )


def test_the_table_keeps_only_the_amount_the_campaigns_and_the_key(engine: Engine) -> None:
    columns = {column["name"] for column in inspect(engine).get_columns("sponsor_preferences")}

    # No company name, no card data, no e-mail or phone, and no free-text message.
    assert columns == {"id", "amount", "campaign_ids", "is_demo", "created_at", "idempotency_key"}
