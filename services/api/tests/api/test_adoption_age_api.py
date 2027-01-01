"""B-237: the label of the adoption-wait model uses the age of the shelter on each public page and
in the moderator queue.
"""

from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, event, select
from sqlalchemy.orm import Session

from app import adoption
from app.db.models import Campaign, CampaignRevision
from tests.api.donors import animals, donor_of
from tests.api.moderation import moderator_of, report
from tests.api.shelter_campaigns import (
    SHELTER,
    add_photo,
    create,
    edit,
    end_translation,
    member,
    publish,
)
from tests.api.test_adoption_age import UNCLEAR
from tests.api.test_adoption_model import TEST_MODEL

# With TEST_MODEL, a dog of the mean age has the label and a cat of the mean age does not.
CASES = [
    ("dog", "1 month", False),
    ("dog", "3 Minggu", False),
    ("dog", "", True),
    ("dog", "old", True),
    ("cat", "2 years", True),
    ("cat", "1 tahun 6 bulan", True),
    ("cat", "", False),
    ("cat", "3", False),
    ("cat", "2-3 years", False),
]


@pytest.fixture(autouse=True)
def model(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    """The client fixture sets no model, so this fixture sets TEST_MODEL after it."""
    monkeypatch.setattr(adoption, "MODEL", TEST_MODEL)


def sent(staff: TestClient, engine: Engine, species: str, age: str) -> str:
    """A campaign in review. Its text has one edit, thus it has two revisions."""
    campaign = str(create(staff, species=species, age=age)["id"])
    assert edit(staff, campaign).status_code == 201
    add_photo(staff, campaign)
    assert publish(staff, campaign, 2).status_code == 200
    end_translation(engine, campaign)
    return campaign


def approve(moderator: TestClient, campaign: str) -> None:
    response = moderator.post(
        f"/moderation/campaigns/{campaign}/approve", json={"cause": "medical"}
    )
    assert response.status_code == 204, response.text


def labels(campaigns: list[dict[str, Any]], of: dict[str, bool]) -> dict[str, bool]:
    return {c["id"]: c["needs_extra_help"] for c in campaigns if c["id"] in of}


def assert_each_place_has(
    expected: dict[str, bool], client: TestClient, moderator: TestClient
) -> None:
    """Compare the label in the queue, then approve, and compare it in each other place."""
    queue = moderator.get("/moderation/queue").json()
    assert labels(queue["campaigns"], expected) == expected
    donor = donor_of(client)
    for campaign in expected:
        approve(moderator, campaign)
        assert donor.put(f"/donor/follows/{campaign}").status_code == 204
        assert report(client, campaign) == 204

    details = [client.get(f"/campaigns/{campaign}").json() for campaign in expected]
    assert labels(details, expected) == expected
    assert labels(client.get("/campaigns").json(), expected) == expected
    page = client.get(f"/shelter-pages/{SHELTER}").json()
    assert labels(page["campaigns"], expected) == expected
    assert labels(animals(donor)["campaigns"], expected) == expected
    queue = moderator.get("/moderation/queue").json()
    assert labels(queue["reported"], expected) == expected


def test_each_place_gives_the_label_of_the_stated_age(client: TestClient, engine: Engine) -> None:
    staff = member(client, engine)
    expected = {sent(staff, engine, species, age): label for species, age, label in CASES}

    assert_each_place_has(expected, client, moderator_of(client, engine))


def test_no_unclear_age_text_causes_an_error(client: TestClient, engine: Engine) -> None:
    """A cat of 2 years is the control: the pages do read the age."""
    staff = member(client, engine)
    expected = {sent(staff, engine, "cat", age): False for age in UNCLEAR}
    expected[sent(staff, engine, "cat", "2 years")] = True

    assert_each_place_has(expected, client, moderator_of(client, engine))


def test_a_revision_without_an_age_gives_the_mean_age(client: TestClient, engine: Engine) -> None:
    """The same cat has the label with its age, and no label without the age in the JSON."""
    campaign = sent(member(client, engine), engine, "cat", "2 years")
    moderator = moderator_of(client, engine)
    approve(moderator, campaign)
    assert client.get(f"/campaigns/{campaign}").json()["needs_extra_help"] is True

    with Session(engine) as session, session.begin():
        query = select(CampaignRevision).join(Campaign).where(Campaign.slug == campaign)
        for revision in session.scalars(query):
            facts = {k: v for k, v in revision.content["facts"].items() if k != "age"}
            revision.content = {**revision.content, "facts": facts}

    assert client.get(f"/campaigns/{campaign}").json()["needs_extra_help"] is False


@contextmanager
def statements(engine: Engine) -> Iterator[list[str]]:
    """The SQL statements that the engine runs in the block."""
    seen: list[str] = []

    def add(_conn: object, _cursor: object, statement: str, *_rest: object) -> None:
        seen.append(statement)

    event.listen(engine, "before_cursor_execute", add)
    try:
        yield seen
    finally:
        event.remove(engine, "before_cursor_execute", add)


def test_the_list_makes_no_query_for_each_campaign(client: TestClient, engine: Engine) -> None:
    with statements(engine) as few:
        before = client.get("/campaigns").json()
    staff, moderator = member(client, engine), moderator_of(client, engine)
    added = [sent(staff, engine, "cat", "2 years") for _ in range(3)]
    for campaign in added:
        approve(moderator, campaign)

    with statements(engine) as more:
        after = client.get("/campaigns").json()

    assert [c["id"] for c in after] == [c["id"] for c in before] + added
    assert labels(after, dict.fromkeys(added, True)) == dict.fromkeys(added, True)
    assert more == few != []
