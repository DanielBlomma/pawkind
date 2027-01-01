"""B-246: the OpenAPI text of POST /sponsorships agrees with what the API does."""

from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select

from app.db.models import Campaign, SponsorPreference
from app.main import app
from tests.api.sponsorships import sponsor

SPEC: dict[str, Any] = app.openapi()
POST = SPEC["paths"]["/sponsorships"]["post"]
THREE = ["milo-vaccines", "bella-leg-surgery", "lucky-rescue"]
OPERATION = (
    "Record the total amount and the campaign IDs of one simulated sponsorship. "
    "The API does not split the amount. No money moves, and the raised amounts do not change. "
    "A second request with the same Idempotency-Key adds no record and gives the same answer. "
    'The rate limit "sponsorship" (B-33) counts each request of one client.'
)
REQUEST = "The total amount and the campaign IDs to record. No company name, no card data."
ANSWER = "The record of a simulated sponsorship. A replay of the request gives the same answer."


def described(name: str) -> tuple[str, dict[str, str]]:
    """The description of a schema, and the description of each field that has one."""
    schema = SPEC["components"]["schemas"][name]
    fields = schema["properties"].items()
    return " ".join(schema["description"].split()), {
        field: value["description"] for field, value in fields if "description" in value
    }


def test_the_descriptions_say_total_and_campaign_ids_and_no_split() -> None:
    """The full texts, so that no other sentence can say that the API splits the amount."""
    assert " ".join(POST["description"].split()) == OPERATION
    assert described("SponsorshipIn") == (
        REQUEST,
        {"amount": "MYR, with a maximum of two decimals."},
    )
    assert described("Sponsorship") == (ANSWER, {})


def test_the_api_records_and_returns_the_total_and_the_campaigns_with_no_parts(
    client: TestClient, engine: Engine
) -> None:
    """Old behavior: this test also passes before B-246."""
    response = sponsor(client, campaign_ids=THREE, amount=100)

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {"reference", "campaign_ids", "amount", "created_at", "simulated"}
    assert (body["campaign_ids"], body["amount"]) == (THREE, 100)
    with engine.connect() as connection:
        ids = {slug: id_ for slug, id_ in connection.execute(select(Campaign.slug, Campaign.id))}
        query = select(SponsorPreference.amount, SponsorPreference.campaign_ids)
        records = connection.execute(query).all()
    assert [tuple(record) for record in records] == [(100, [ids[slug] for slug in THREE])]
