"""B-77 T2 (tester): the API accepts only the species cat and dog (#2742), also in edge cases."""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import Animal
from tests.api.shelter_campaigns import FACTS, SHELTER, counts, create, member

WRONG: list[Any] = ["rabbit", "Rabbit", "RABBIT", "arnab", "", " ", "other", "hamster", "Cat"]
WRONG += ["dog "]


@pytest.mark.parametrize("species", WRONG)
def test_a_filter_with_a_wrong_species_gives_422(client: TestClient, species: str) -> None:
    assert client.get("/campaigns", params={"species": species}).status_code == 422


@pytest.mark.parametrize("species", ["cat", "dog"])
def test_the_filter_cat_or_dog_gives_4_campaigns_of_that_species(
    client: TestClient, species: str
) -> None:
    response = client.get("/campaigns", params={"species": species})
    assert response.status_code == 200
    assert [card["animal"]["species"] for card in response.json()] == [species] * 4


@pytest.mark.parametrize("species", [*WRONG, None, 1])
def test_a_new_campaign_with_a_wrong_species_gives_422(
    client: TestClient, engine: Engine, species: Any
) -> None:
    staff = member(client, engine)
    before = counts(engine)
    body = {"locale": "en", "facts": {**FACTS, "species": species}}
    response = staff.post(f"/shelters/{SHELTER}/campaigns", json=body)
    assert response.status_code == 422
    assert counts(engine) == before


def test_a_new_campaign_without_a_species_gives_422(client: TestClient, engine: Engine) -> None:
    facts = {key: value for key, value in FACTS.items() if key != "species"}
    response = member(client, engine).post(
        f"/shelters/{SHELTER}/campaigns", json={"locale": "en", "facts": facts}
    )
    assert response.status_code == 422


@pytest.mark.parametrize("species", ["cat", "dog"])
def test_a_new_campaign_of_a_cat_or_a_dog_is_saved(
    client: TestClient, engine: Engine, species: str
) -> None:
    campaign = create(member(client, engine), animal_name=f"New {species}", species=species)
    assert campaign["facts"]["species"] == species
    with Session(engine) as session:
        query = select(Animal.species).where(Animal.name == f"New {species}")
        assert session.scalars(query).all() == [species]
