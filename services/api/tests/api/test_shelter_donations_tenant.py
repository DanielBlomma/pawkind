"""B-52 criterion 3 and B-19 (#2129): only the owner shelter of a campaign can read its donations.

tests/api/isolation.py checks each logged-in member. These tests check the requests without login.
"""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from tests.api.donations import donate
from tests.api.login import client_of

SEED = json.loads((Path(__file__).parents[2] / "app/seed/demo_fixtures.json").read_text())
OWNER = {c["slug"]: c["shelter"] for c in SEED["campaigns"]}
SHELTERS = [s["slug"] for s in SEED["shelters"]]
NOT_FOUND = {"detail": "Campaign not found"}
LOGIN_REQUIRED = {"detail": "Login required"}


def get(client: TestClient, shelter: str, campaign: str) -> tuple[int, object]:
    response = client.get(f"/shelters/{shelter}/campaigns/{campaign}/donations")
    return response.status_code, response.json()


def test_without_login_only_the_demo_shelter_is_open(client: TestClient) -> None:
    assert len(SHELTERS) == 4
    assert len(OWNER) == 10
    for shelter in SHELTERS:
        for campaign, owner in OWNER.items():
            status, body = get(client, shelter, campaign)
            if shelter != "paws-haven-kl":
                assert (status, body) == (401, LOGIN_REQUIRED), (shelter, campaign)
            elif owner == shelter:
                assert status == 200, (shelter, campaign)
                assert body["campaign_id"] == campaign  # type: ignore[index]
            else:
                assert (status, body) == (404, NOT_FOUND), (shelter, campaign)


@pytest.mark.parametrize(
    ("shelter", "campaign", "answer"),
    [
        ("no-such-shelter", "milo-vaccines", (401, LOGIN_REQUIRED)),
        ("no-such-shelter", "no-such-campaign", (401, LOGIN_REQUIRED)),
        ("PAWS-HAVEN-KL", "milo-vaccines", (401, LOGIN_REQUIRED)),
        ("paws-haven-kl%20", "milo-vaccines", (401, LOGIN_REQUIRED)),
        ("paws-haven-kl%00", "milo-vaccines", (401, LOGIN_REQUIRED)),
        ("paws-haven-kl", "no-such-campaign", (404, NOT_FOUND)),
        ("paws-haven-kl", "MILO-VACCINES", (404, NOT_FOUND)),
        ("paws-haven-kl", "milo-vaccines%20", (404, NOT_FOUND)),
        ("paws-haven-kl", "x" * 5000, (404, NOT_FOUND)),
    ],
)
def test_an_unknown_shelter_or_campaign_gives_no_data(
    client: TestClient, shelter: str, campaign: str, answer: tuple[int, object]
) -> None:
    assert get(client, shelter, campaign) == answer


def test_a_donation_of_another_shelter_is_not_in_the_list(
    client: TestClient, engine: Engine
) -> None:
    before = {c: get(client, "paws-haven-kl", c) for c, o in OWNER.items() if o == "paws-haven-kl"}
    assert donate(client, campaign_id="bella-leg-surgery", amount=10_000).status_code == 201

    after = {c: get(client, "paws-haven-kl", c) for c in before}
    assert after == before
    status, body = get(
        client_of(client, engine, "selangor-stray-care"), "selangor-stray-care", "bella-leg-surgery"
    )
    assert status == 200
    assert body["donations"][0]["amount"] == 10_000  # type: ignore[index]
    assert get(client, "paws-haven-kl", "bella-leg-surgery") == (404, NOT_FOUND)
