"""B-22 criterion 5: the draft of the API contains only the source facts (#2132, #2135)."""

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.campaigns.schemas import Locale
from app.shelter_campaigns.template import SPECIES, TEMPLATES
from tests.api.shelter_campaigns import FACTS, create, member

MESSAGES = Path(__file__).parents[4] / "apps/web/messages"
NO_AGE = {
    "title": "Help Milo: an eye operation",
    "story": "Milo is a cat.",
    "need": "The funding target is RM 1,200. The money pays for: an eye operation",
}


def test_the_draft_leaves_out_the_age_that_the_shelter_did_not_give(
    client: TestClient, engine: Engine
) -> None:
    body = create(member(client, engine), age="   ")

    assert body["revision"]["number"] == 1
    assert body["revision"]["parts"] == NO_AGE
    assert body["facts"]["age"] == ""
    assert "Age" not in json.dumps(body["revision"]["parts"])


@pytest.mark.parametrize("locale", ["en", "ms"])
def test_each_word_of_the_draft_is_a_fact_or_the_template(
    client: TestClient, engine: Engine, locale: Locale
) -> None:
    facts = {**FACTS, "animal_name": "Zq-7", "age": "3 bulan", "care_need": "xk vet bill"}
    shelter = member(client, engine)
    response = shelter.post(
        "/shelters/selangor-stray-care/campaigns", json={"locale": locale, "facts": facts}
    )
    parts = response.json()["revision"]["parts"]

    values = {
        "{animal_name}": "Zq-7",
        "{age}": "3 bulan",
        "{care_need}": "xk vet bill",
        "{target}": "RM 1,200",
        "{species}": SPECIES[locale]["cat"],
    }
    texts = TEMPLATES[locale]
    for name in ("title", "story", "need"):
        expected = texts[name] + (texts["age"] if name == "story" else "")
        for key, value in values.items():
            expected = expected.replace(key, value)
        assert parts[name] == expected, name


def test_a_fact_is_plain_text_and_never_a_part_of_the_template(
    client: TestClient, engine: Engine
) -> None:
    body = create(member(client, engine), animal_name="{care_need}", care_need="{target} {age}")

    assert body["revision"]["parts"]["title"] == "Help {care_need}: {target} {age}"
    assert body["revision"]["parts"]["story"] == "{care_need} is a cat. Age: 2 years."


def icu(template: str, locale: Locale) -> str:
    """The text of the template in the ICU form of the message files of the web app."""
    names = {"{animal_name}": "{animalName}", "{care_need}": "{careNeed}"}
    words = " ".join(f"{k} {{{v}}}" for k, v in SPECIES[locale].items())
    names["{species}"] = f"{{species, select, {words}}}"
    for key, value in names.items():
        template = template.replace(key, value)
    return template


@pytest.mark.parametrize("locale", ["en", "ms"])
def test_the_template_is_the_text_of_the_prototype(locale: Locale) -> None:
    web = json.loads((MESSAGES / f"{locale}.json").read_text())["CampaignDraft"]
    texts = TEMPLATES[locale]

    assert web["title"] == icu(texts["title"], locale)
    assert web["story"] == icu(texts["story"], locale)
    assert web["storyAge"] == icu(texts["story"] + texts["age"], locale)
    assert web["need"] == icu(texts["need"], locale)
