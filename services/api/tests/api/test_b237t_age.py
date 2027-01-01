"""B-237 (tester): the API gives the model the exact age of the first revision, or the mean age."""

from typing import Any

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app import adoption
from app.adoption.predict import is_high_wait
from app.db.models import Campaign, CampaignRevision
from tests.api.moderation import moderator_of
from tests.api.shelter_campaigns import (
    FACTS,
    SHELTER,
    add_photo,
    edit,
    end_translation,
    member,
    publish,
)
from tests.api.test_adoption_age_api import statements
from tests.api.test_adoption_model import TEST_MODEL

# The mean log age of the test model is 1, thus the mean age is e - 1 months.
MEAN = 1.718281828459045
# The age text of the shelter (None: the request has no age) and the months by hand.
AGES: list[tuple[str | None, float]] = [
    (None, MEAN),
    ("", MEAN),
    ("2-3 years", MEAN),
    ("0 months", 0),
    ("2 years", 24),
    (" 1 TAHUN 6 Bulan ", 18),
    ("13 weeks", 3),
]


@pytest.fixture
def given(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> list[float]:
    """The ages that the API gives to the test model. The model still predicts."""
    ages: list[float] = []

    def spy(model: Any, species: str, age: float, *rest: Any) -> bool:
        ages.append(age)
        return is_high_wait(model, species, age, *rest)

    monkeypatch.setattr(adoption, "MODEL", TEST_MODEL)
    monkeypatch.setattr(adoption, "is_high_wait", spy)
    return ages


def in_review(staff: TestClient, engine: Engine, age: str | None) -> str:
    """A cat in review, with two revisions."""
    facts = {key: value for key, value in FACTS.items() if key != "age"}
    if age is not None:
        facts["age"] = age
    body = {"locale": "en", "facts": facts}
    made = staff.post(f"/shelters/{SHELTER}/campaigns", json=body)
    assert made.status_code == 201, made.text
    campaign = str(made.json()["id"])
    assert edit(staff, campaign).status_code == 201
    add_photo(staff, campaign)
    assert publish(staff, campaign, 2).status_code == 200
    end_translation(engine, campaign)
    return campaign


def ages_of(
    answer: Response, campaigns: list[dict[str, Any]], given: list[float]
) -> dict[str, float]:
    """The age that the model got for each campaign of the answer, in the sequence of the answer."""
    assert answer.status_code == 200
    return {campaign["id"]: age for campaign, age in zip(campaigns, given, strict=True)}


def labels_of(answer: Response, campaigns: list[dict[str, Any]]) -> dict[str, bool]:
    assert answer.status_code == 200
    return {campaign["id"]: campaign["needs_extra_help"] for campaign in campaigns}


def approve(moderator: TestClient, campaign: str) -> None:
    path = f"/moderation/campaigns/{campaign}/approve"
    assert moderator.post(path, json={"cause": "medical"}).status_code == 204


def test_the_queue_the_list_and_the_page_give_the_model_the_exact_age(
    client: TestClient, engine: Engine, given: list[float]
) -> None:
    staff, moderator = member(client, engine), moderator_of(client, engine)
    expected = {in_review(staff, engine, age): pytest.approx(months) for age, months in AGES}

    given.clear()
    queue = moderator.get("/moderation/queue")
    assert expected.items() <= ages_of(queue, queue.json()["campaigns"], given).items()

    for campaign, months in expected.items():
        approve(moderator, campaign)
        given.clear()
        page = client.get(f"/campaigns/{campaign}")
        assert ages_of(page, [page.json()], given) == {campaign: months}
    given.clear()
    every = client.get("/campaigns")
    assert expected.items() <= ages_of(every, every.json(), given).items()


@pytest.mark.usefixtures("given")
def test_each_place_reads_the_age_of_the_first_revision(client: TestClient, engine: Engine) -> None:
    """A cat of 2 years has the label. Without the age, the same cat has no label."""
    campaign = in_review(member(client, engine), engine, "2 years")
    with Session(engine) as session, session.begin():
        query = select(CampaignRevision).join(Campaign).where(Campaign.slug == campaign)
        last = session.scalars(query.where(CampaignRevision.number == 2)).one()
        last.content = {**last.content, "facts": {**last.content["facts"], "age": ""}}
    moderator = moderator_of(client, engine)

    queue = moderator.get("/moderation/queue")
    assert labels_of(queue, queue.json()["campaigns"])[campaign] is True
    approve(moderator, campaign)
    page, every = client.get(f"/campaigns/{campaign}"), client.get("/campaigns")
    assert labels_of(page, [page.json()]) == {campaign: True}
    assert labels_of(every, every.json())[campaign] is True


@pytest.mark.usefixtures("given")
def test_the_queue_reads_the_ages_in_the_same_statements(
    client: TestClient, engine: Engine
) -> None:
    """Three more campaigns with an age in the queue: no more statements read the revisions."""
    staff, moderator = member(client, engine), moderator_of(client, engine)
    first = in_review(staff, engine, "2 years")

    def queue_reads() -> tuple[dict[str, bool], int]:
        with statements(engine) as seen:
            queue = moderator.get("/moderation/queue")
        reads = sum("campaign_revisions" in statement for statement in seen)
        return labels_of(queue, queue.json()["campaigns"]), reads

    before, few = queue_reads()
    assert before[first] is True
    added = {in_review(staff, engine, "2 years"): True for _ in range(3)}
    after, more = queue_reads()

    assert after == before | added
    assert more == few > 0
