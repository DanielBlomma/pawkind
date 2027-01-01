"""B-246: the OpenAPI text of POST /sponsorships agrees with what the API does."""

import re
from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select

from app.db.models import Campaign, SponsorPreference
from app.main import app
from tests.api.sponsorships import sponsor

SPEC: dict[str, Any] = app.openapi()
POST = SPEC["paths"]["/sponsorships"]["post"]
THREE = ["milo-vaccines", "bella-leg-surgery", "lucky-rescue"]
NO_SPLIT = "The API does not split the amount."


def texts(part: Any) -> list[str]:
    """Each title, summary and description in a part of the OpenAPI document, on one line."""
    if isinstance(part, list):
        return [text for item in part for text in texts(item)]
    if not isinstance(part, dict):
        return []
    own = [v for k, v in part.items() if k in {"title", "summary", "description"}]
    found = [" ".join(text.split()) for text in own if isinstance(text, str)]
    return found + [text for value in part.values() for text in texts(value)]


def test_the_descriptions_say_total_and_campaign_ids_and_no_split() -> None:
    schemas = SPEC["components"]["schemas"]
    operation = " ".join(POST["description"].split())
    request = schemas["SponsorshipIn"]["description"]

    for text in (operation, request):
        assert "total amount and the campaign IDs" in text
    assert NO_SPLIT in operation

    everything = " ".join(texts([POST, schemas["SponsorshipIn"], schemas["Sponsorship"]]))
    claims = everything.replace(NO_SPLIT, "")
    assert not re.search(r"split|divid|equal|even(ly)?\b|share|\bparts?\b", claims, re.IGNORECASE)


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
