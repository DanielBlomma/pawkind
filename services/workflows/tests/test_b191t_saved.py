"""B-191 criteria 1 and 2 (tester): 12 ordinary first words in each language, which are not in the
tests of the coder and not in COMMON. The about text, the team text and the campaign story are
saved.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.b191t import DIRECTIONS, PAIRS, Judge, about_translation, first
from tests.first_words import SENTENCES
from tests.shelter_texts import add_person, card_of, run, save_card
from tests.translations import (
    GOOD_MS,
    SOURCE,
    add_campaign,
    run_translation,
    stub_tools,
    texts,
)
from workflows.translations.lists import COMMON

ROLES = {"en": "Cat carer", "ms": "Penjaga kucing"}
PARTS = {"en": SOURCE, "ms": GOOD_MS}
CASES = [
    pytest.param(locale, target, pair, id=f"{locale}-{first(pair[locale == 'ms'])}")
    for locale, target in DIRECTIONS
    for pair in PAIRS
]


def of(pair: tuple[str, str], locale: str) -> str:
    return pair[0] if locale == "en" else pair[1]


def test_the_first_words_are_new_and_no_list_has_them() -> None:
    for locale in ("en", "ms"):
        words = {first(of(pair, locale)).lower() for pair in PAIRS}
        coder = {first(of(pair, locale)).lower() for pair in SENTENCES}
        assert len(words) == len(PAIRS) >= 10
        assert not words & (COMMON | coder)


@pytest.mark.parametrize(("locale", "target", "pair"), CASES)
def test_each_text_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str, pair: tuple[str, str]
) -> None:
    source, reply = of(pair, locale), of(pair, target)
    ordinary = {first(reply): first(source)}
    card = {"role": ROLES[target], "text": reply}
    parts = {**PARTS[locale], "story": source}
    person = add_person(engine, shelter)
    campaign = add_campaign(engine, shelter, parts, locale)

    about = about_translation(
        engine, shelter, source, locale, Judge(parts={"about": reply}, ordinary=ordinary)
    )
    job = save_card(engine, shelter, person, {"role": ROLES[locale], "text": source}, locale)
    run(engine, stub_tools(Judge(parts=card, ordinary=ordinary)), job)
    stub = Judge(parts={**PARTS[target], "story": reply}, ordinary=ordinary)
    run_translation(engine, shelter, campaign, stub_tools(stub), parts, locale)

    assert about == reply
    assert card_of(engine, person)[4] == card
    assert texts(engine, campaign)["story"] == {locale: source, target: reply}


@pytest.mark.parametrize("confirmed", [True, False])
def test_a_word_that_no_list_can_have_needs_the_confirmation(
    engine: Engine, shelter: uuid.UUID, confirmed: bool
) -> None:
    """The words are not real words. Thus only the reply of the model can save the translation."""
    source, reply = "Zorvaks feed the cats.", "Zorvakan memberi makan kucing."
    stub = Judge(parts={"about": reply}, ordinary={"Zorvakan": "Zorvaks"} if confirmed else {})

    about = about_translation(engine, shelter, source, "en", stub)

    assert about == (reply if confirmed else None)
    assert len(stub.requests) == 2


def test_the_source_word_can_be_at_an_other_place(engine: Engine, shelter: uuid.UUID) -> None:
    source = "Each morning teachers feed the cats."
    reply = "Guru memberi makan kucing setiap pagi."
    stub = Judge(parts={"about": reply}, ordinary={"Guru": "teachers"})

    assert about_translation(engine, shelter, source, "en", stub) == reply
