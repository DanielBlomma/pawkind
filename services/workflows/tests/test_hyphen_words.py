"""B-199: a conjunction inside a word with hyphens ("black-and-white") does not divide a claim, so a
correct translation of it is saved. The model stub confirms the meaning. A conjunction between words
still divides a claim.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.shelter_texts import about_of, add_person, card_of, run, save_about, save_card
from tests.translations import (
    GOOD_MS,
    SOURCE,
    add_campaign,
    only_original,
    run_translation,
    stub_of,
    stub_tools,
    texts,
)
from workflows.translations.first_words import claims

CONJUNCTIONS = ["and", "but", "or", "dan", "tetapi", "atau", "serta", "AND"]
HYPHENS = ["-", "\u2010", "\u2011"]
DIRECTIONS = [("en", "ms"), ("ms", "en")]
HYPHENATED = {
    "en": "We care for black-and-white cats.",
    "ms": "Kami menjaga kucing hitam putih.",
}
# The conjunction is a word of its own on one side only: the check refuses the pair.
SEPARATE = {**HYPHENATED, "en": "We care for black and white cats."}
PARTS = {"en": SOURCE, "ms": GOOD_MS}
ROLES = {"en": "Cat carer", "ms": "Penjaga kucing"}


def split(text: str) -> list[str]:
    return [claim.text for claim in claims(text)]


@pytest.mark.parametrize("hyphen", HYPHENS, ids=["ascii", "unicode", "non-breaking"])
@pytest.mark.parametrize("word", CONJUNCTIONS)
def test_a_conjunction_inside_a_hyphen_word_stays_in_its_claim(word: str, hyphen: str) -> None:
    for part in (f"x{hyphen}{word}{hyphen}y", f"x{hyphen}{word}", f"{word}{hyphen}y"):
        assert split(f"cats {part} dogs") == [f"cats {part} dogs"]


@pytest.mark.parametrize("word", CONJUNCTIONS)
def test_a_conjunction_between_words_divides_a_claim(word: str) -> None:
    assert split(f"cats {word} dogs") == ["cats", "dogs"]


@pytest.mark.parametrize("dash", [*HYPHENS, "\u2013", "\u2014"])
@pytest.mark.parametrize("word", CONJUNCTIONS)
def test_a_dash_with_a_space_makes_no_hyphen_word(word: str, dash: str) -> None:
    assert split(f"cats {dash} {word} dogs") == [f"cats {dash}", "dogs"]
    assert split(f"cats {dash}{word} dogs") == [f"cats {dash}", "dogs"]
    assert split(f"cats {word} {dash} dogs") == ["cats", f"{dash} dogs"]
    assert split(f"cats {word}{dash} dogs") == ["cats", f"{dash} dogs"]


@pytest.mark.parametrize("dash", ["\u2013", "\u2014"])
def test_a_long_dash_is_no_hyphen(dash: str) -> None:
    assert split(f"cats{dash}and{dash}dogs") == [f"cats{dash}", f"{dash}dogs"]


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_a_campaign_with_a_hyphen_word_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    parts = {**PARTS[locale], "story": HYPHENATED[locale]}
    reply = {**PARTS[target], "story": HYPHENATED[target]}
    campaign = add_campaign(engine, shelter, parts, locale)
    stub = stub_of(reply)

    run_translation(engine, shelter, campaign, stub_tools(stub), parts, locale)

    assert len(stub.requests) == 2
    assert texts(engine, campaign)["story"] == HYPHENATED


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_an_about_text_with_a_hyphen_word_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    job = save_about(engine, shelter, HYPHENATED[locale], locale)
    stub = stub_of({"about": HYPHENATED[target]})

    run(engine, stub_tools(stub), job)

    assert len(stub.requests) == 2
    assert about_of(engine, shelter) == (HYPHENATED[locale], locale, HYPHENATED[target])


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_a_team_card_with_a_hyphen_word_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    person = add_person(engine, shelter)
    source, card = ({"role": ROLES[x], "text": HYPHENATED[x]} for x in (locale, target))
    job = save_card(engine, shelter, person, source, locale)
    stub = stub_of(card)

    run(engine, stub_tools(stub), job)

    assert len(stub.requests) == 2
    assert card_of(engine, person)[4] == card


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_a_separate_conjunction_on_one_side_is_refused(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    parts = {**PARTS[locale], "story": SEPARATE[locale]}
    campaign = add_campaign(engine, shelter, parts, locale)
    stub = stub_of({**PARTS[target], "story": SEPARATE[target]})

    run_translation(engine, shelter, campaign, stub_tools(stub), parts, locale)

    assert len(stub.requests) == 1
    assert texts(engine, campaign) == only_original(parts, locale)


# A known limit: without a dictionary, the rules cannot separate the correct reply from the reply
# that adds dogs. Thus they refuse the two.
@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
@pytest.mark.parametrize(
    "separate",
    [
        {"en": "We care for black and white cats.", "ms": "Kami menjaga kucing hitam dan putih."},
        {"en": "We care for cats and dogs.", "ms": "Kami menjaga kucing hitam dan anjing."},
    ],
    ids=["correct", "added"],
)
def test_separate_words_for_a_hyphen_word_are_refused_by_the_rules(
    engine: Engine, shelter: uuid.UUID, separate: dict[str, str], locale: str, target: str
) -> None:
    source = {"en": HYPHENATED["en"], "ms": "Kami menjaga kucing hitam-dan-putih."}[locale]
    job = save_about(engine, shelter, source, locale)
    stub = stub_of({"about": separate[target]})

    found = run(engine, stub_tools(stub), job)

    assert found.data["translation"]["error"] == "rejected"
    assert len(stub.requests) == 1
    assert about_of(engine, shelter) == (source, locale, None)
