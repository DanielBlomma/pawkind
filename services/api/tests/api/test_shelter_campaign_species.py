"""B-77: a new campaign is only a cat or a dog (#2742). A campaign from before B-77 can keep the
species "other", and the member can still read, edit and publish it.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.db.models import Campaign, CampaignRevision
from tests.api.shelter_campaigns import (
    FACTS,
    SHELTER,
    add_photo,
    counts,
    create,
    edit,
    member,
    path,
    publish,
)


@pytest.mark.parametrize("species", ["rabbit", "other", "bird"])
def test_a_new_campaign_with_another_species_gives_422(
    client: TestClient, engine: Engine, species: str
) -> None:
    staff = member(client, engine)
    before = counts(engine)
    body = {"locale": "en", "facts": {**FACTS, "species": species}}
    response = staff.post(f"/shelters/{SHELTER}/campaigns", json=body)
    assert response.status_code == 422
    assert counts(engine) == before


def make_old(engine: Engine, slug: str) -> None:
    """Change the stored facts of revision 1 to "other", as a campaign from before B-77 has."""
    with Session(engine) as session, session.begin():
        query = select(CampaignRevision).join(Campaign).where(Campaign.slug == slug)
        revision = session.scalars(query).one()
        revision.content["facts"]["species"] = "other"
        flag_modified(revision, "content")


def test_an_old_campaign_with_other_can_be_read_edited_and_published(
    client: TestClient, engine: Engine
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    make_old(engine, campaign)

    one = staff.get(path(campaign))
    listed = staff.get(f"/shelters/{SHELTER}/campaigns")
    assert one.status_code == 200
    assert one.json()["facts"]["species"] == "other"
    assert [item["facts"]["species"] for item in listed.json()] == ["other"]
    edited = edit(staff, campaign)
    assert edited.status_code == 201
    assert edited.json()["facts"]["species"] == "other"
    add_photo(staff, campaign)
    assert publish(staff, campaign, 2).status_code == 200
