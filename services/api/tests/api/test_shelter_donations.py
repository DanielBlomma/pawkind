"""B-52: the donation list of one campaign for the shelter that owns it (criteria 1, 2 and 3)."""

from decimal import Decimal
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.orm import Session

from app.db.models import Campaign, DonationSimulation
from app.shelters import queries
from tests.api.donations import donate
from tests.api.login import client_of
from tests.api.test_contract import assert_agrees_with_the_schema

PATH = "/shelters/{shelter_id}/campaigns/{campaign_id}/donations"


def donations_of(client: TestClient, shelter: str, campaign: str) -> Any:
    return client.get(f"/shelters/{shelter}/campaigns/{campaign}/donations")


def test_the_list_has_the_demo_donations_newest_first(client: TestClient) -> None:
    body = donations_of(client, "paws-haven-kl", "milo-vaccines").json()

    assert body["campaign_id"] == "milo-vaccines"
    assert body["raised"] == 120
    assert [(d["created_at"], d["amount"], d["demo"]) for d in body["donations"]] == [
        ("2026-12-12T00:00:00Z", 50, True),
        ("2026-12-08T00:00:00Z", 20, True),
        ("2026-12-06T00:00:00Z", 50, True),
    ]


def test_a_new_donation_is_first_in_the_list_and_in_the_public_raised_amount(
    client: TestClient,
) -> None:
    assert donate(client, amount=25.5).status_code == 201

    body = donations_of(client, "paws-haven-kl", "milo-vaccines").json()
    public = client.get("/campaigns/milo-vaccines").json()["raised"]

    assert body["raised"] == public == 145.5
    assert [(d["amount"], d["demo"]) for d in body["donations"]] == [
        (25.5, False),
        (50, True),
        (20, True),
        (50, True),
    ]


def test_another_shelter_cannot_read_the_donations_of_the_campaign(
    client: TestClient, engine: Engine
) -> None:
    # bella-leg-surgery belongs to selangor-stray-care, not to paws-haven-kl (#2129).
    member = client_of(client, engine, "selangor-stray-care")
    assert donations_of(member, "selangor-stray-care", "bella-leg-surgery").status_code == 200

    response = donations_of(member, "paws-haven-kl", "bella-leg-surgery")

    assert response.status_code == 404
    assert response.json() == {"detail": "Campaign not found"}


@pytest.mark.parametrize(
    ("shelter", "campaign"),
    [
        ("paws-haven-kl", "no-such-campaign"),
        ("paws-haven-kl", "milo-vaccines%00"),
    ],
)
def test_an_unknown_campaign_gives_404(client: TestClient, shelter: str, campaign: str) -> None:
    response = donations_of(client, shelter, campaign)

    assert response.status_code == 404
    assert response.json() == {"detail": "Campaign not found"}


def test_a_draft_of_the_shelter_has_an_empty_list(client: TestClient) -> None:
    body = donations_of(client, "paws-haven-kl", "tompok-skin-treatment").json()

    assert body == {"campaign_id": "tompok-skin-treatment", "raised": 0, "donations": []}


@pytest.mark.parametrize("campaign", ["milo-vaccines", "putih-food", "bella-leg-surgery"])
def test_the_answer_agrees_with_the_schema(client: TestClient, campaign: str) -> None:
    donate(client)
    response = donations_of(client, "paws-haven-kl", campaign)

    assert_agrees_with_the_schema(PATH, response)


def test_a_donation_between_the_two_queries_is_in_the_list_and_in_the_raised_amount(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    owned_campaign = queries.owned_campaign

    def then_a_donation(session: Session, shelter: str, slug: str) -> Campaign | None:
        campaign = owned_campaign(session, shelter, slug)
        assert campaign is not None
        with Session(engine) as other, other.begin():
            other.add(
                DonationSimulation(
                    shelter_id=campaign.shelter_id, campaign_id=campaign.id, amount=Decimal("25.5")
                )
            )
        return campaign

    monkeypatch.setattr(queries, "owned_campaign", then_a_donation)
    body = donations_of(client, "paws-haven-kl", "milo-vaccines").json()

    assert body["raised"] == sum(d["amount"] for d in body["donations"]) == 145.5
