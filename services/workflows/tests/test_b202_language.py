"""B-202: a short translation with no word of LANGUAGE_WORDS is saved when the meaning check
confirms it. The prompt of the meaning check asks for the target language. A reply in the source
language, or in a mix of the two languages, is refused by the rules or by the meaning check.
"""

import json
import uuid

import pytest
from sqlalchemy import Engine

from tests.first_words import confirming, entry
from tests.shelter_texts import about_of, add_person, card_of, run, save_about, save_card
from tests.translations import (
    GOOD_MS,
    SOURCE,
    Replies,
    add_campaign,
    only_original,
    run_translation,
    stub_of,
    stub_tools,
    texts,
)
from workflows.translations.lists import LANGUAGE_WORDS, LETTERS

PARTS = {"en": SOURCE, "ms": GOOD_MS}
ROLES = {"en": "Cat carer", "ms": "Penjaga kucing"}
NAMES = {"en": "English", "ms": "Bahasa Melayu (Malay)"}
OTHER = {"en": "ms", "ms": "en"}
COLUMNS = {"title": "name", "story": "story", "need": "purpose"}
REFUSED = '{"all_supported": false}'

# (the source language, the source, the translation, the words that the model confirms: the word
# and its source word). No translation has a word of LANGUAGE_WORDS.
Case = tuple[str, str, str, list[tuple[str, str]]]
SHORT: dict[str, Case] = {
    "animals to ms": ("en", "The animals sleep.", "Haiwan tidur.", [("Haiwan", "animals")]),
    "animals to en": ("ms", "Haiwan itu tidur.", "Animals sleep.", [("Animals", "Haiwan")]),
    "volunteers to ms": (
        "en",
        "Volunteers love animals.",
        "Sukarelawan suka haiwan.",
        [("Sukarelawan", "Volunteers")],
    ),
    "volunteers to en": (
        "ms",
        "Sukarelawan suka haiwan.",
        "Volunteers love animals.",
        [("Volunteers", "Sukarelawan")],
    ),
    "Sunday to ms": (
        "en",
        "Visitors arrive next Sunday morning.",
        "Pelawat tiba pagi Ahad nanti.",
        [("Pelawat", "Visitors"), ("Ahad", "Sunday")],
    ),
    "Sunday to en": (
        "ms",
        "Pelawat tiba pagi Ahad nanti.",
        "Visitors arrive next Sunday morning.",
        [("Visitors", "Pelawat"), ("Sunday", "Ahad")],
    ),
}
short_texts = pytest.mark.parametrize(
    ("locale", "source", "reply", "words"), SHORT.values(), ids=SHORT.keys()
)


def confirmed(parts: dict[str, str], words: list[tuple[str, str]]) -> Replies:
    entries = [entry(word, source, position=n) for n, (word, source) in enumerate(words, 1)]
    return confirming(parts, *entries)


def assert_asks_for_the_target(stub: Replies, locale: str) -> None:
    """The reply can be true only for a text in the target language."""
    _, condition = stub.requests[1].system.split('Reply {"all_supported": true} only when')
    assert f"in {NAMES[OTHER[locale]]}" in condition


def test_no_short_translation_has_a_word_of_the_lists() -> None:
    known = LANGUAGE_WORDS["en"] | LANGUAGE_WORDS["ms"]
    for _, _, reply, _ in SHORT.values():
        assert not known.intersection(LETTERS.findall(reply.lower()))


@short_texts
def test_a_short_about_text_is_saved(
    engine: Engine,
    shelter: uuid.UUID,
    locale: str,
    source: str,
    reply: str,
    words: list[tuple[str, str]],
) -> None:
    job = save_about(engine, shelter, source, locale)
    stub = confirmed({"about": reply}, words)

    run(engine, stub_tools(stub), job)

    assert about_of(engine, shelter) == (source, locale, reply)
    assert_asks_for_the_target(stub, locale)


@short_texts
def test_a_short_team_text_is_saved(
    engine: Engine,
    shelter: uuid.UUID,
    locale: str,
    source: str,
    reply: str,
    words: list[tuple[str, str]],
) -> None:
    person = add_person(engine, shelter)
    job = save_card(engine, shelter, person, {"role": ROLES[locale], "text": source}, locale)
    card = {"role": ROLES[OTHER[locale]], "text": reply}

    run(engine, stub_tools(confirmed(card, words)), job)

    assert card_of(engine, person)[4] == card


@pytest.mark.parametrize("part", COLUMNS)
@short_texts
def test_a_short_campaign_part_is_saved(
    engine: Engine,
    shelter: uuid.UUID,
    part: str,
    locale: str,
    source: str,
    reply: str,
    words: list[tuple[str, str]],
) -> None:
    parts = {**PARTS[locale], part: source}
    campaign = add_campaign(engine, shelter, parts, locale)
    stub = confirmed({**PARTS[OTHER[locale]], part: reply}, words)

    run_translation(engine, shelter, campaign, stub_tools(stub), parts, locale)

    assert texts(engine, campaign)[COLUMNS[part]] == {locale: source, OTHER[locale]: reply}
    assert_asks_for_the_target(stub, locale)


def run_both(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, reply: str, verdict: str
) -> list[Replies]:
    """Run the reply as the story of a campaign and as an about text. Each one must keep only its
    original text. Returns the two stubs.
    """
    parts = {**PARTS[locale], "story": source}
    campaign = add_campaign(engine, shelter, parts, locale)
    about = save_about(engine, shelter, source, locale)
    stubs = [
        stub_of({**PARTS[OTHER[locale]], "story": reply}, verdict),
        stub_of({"about": reply}, verdict),
    ]

    story = run_translation(engine, shelter, campaign, stub_tools(stubs[0]), parts, locale)
    found = run(engine, stub_tools(stubs[1]), about)

    assert [job.data["translation"]["error"] for job in (story, found)] == ["rejected"] * 2
    assert texts(engine, campaign) == only_original(parts, locale)
    assert about_of(engine, shelter) == (source, locale, None)
    return stubs


# (the source language, the source, the reply). The reply has a word of the lists.
LISTED = {
    "English for ms": ("en", "Volunteers love animals.", "Volunteers love the animals."),
    "Malay for en": ("ms", "Sukarelawan suka haiwan.", "Sukarelawan sangat suka haiwan."),
    "a mix for ms": ("en", "Volunteers love animals.", "Sukarelawan love the haiwan."),
    "a mix for en": ("ms", "Sukarelawan suka haiwan.", "Volunteers sangat suka animals."),
    # Only the first word is in the lists. The source has it with a capital letter too.
    "English with The": ("en", "The animals sleep.", "The animals rest."),
    "Malay with Dia": ("ms", "Dia tidur.", "Dia rehat."),
    "a mix with The": ("en", "The animals sleep.", "The haiwan tidur."),
    "a mix with Dia": ("ms", "Dia tidur.", "Dia sleeps."),
}


@pytest.mark.parametrize(("locale", "source", "reply"), LISTED.values(), ids=LISTED.keys())
def test_the_rules_refuse_the_wrong_language(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, reply: str
) -> None:
    for stub in run_both(engine, shelter, locale, source, reply, '{"all_supported": true}'):
        assert len(stub.requests) == 1


# The reply has no word of the lists, so only the meaning check can refuse it.
UNLISTED = {
    "English for ms": ("en", "Volunteers love animals.", "Volunteers adore animals."),
    "Malay for en": ("ms", "Sukarelawan suka haiwan.", "Sukarelawan sayang haiwan."),
    "a mix for ms": ("en", "Volunteers love animals.", "Volunteers suka haiwan."),
    "a mix for en": ("ms", "Sukarelawan suka haiwan.", "Sukarelawan love animals."),
}


@pytest.mark.parametrize(("locale", "source", "reply"), UNLISTED.values(), ids=UNLISTED.keys())
def test_the_meaning_check_refuses_the_wrong_language(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, reply: str
) -> None:
    for stub in run_both(engine, shelter, locale, source, reply, REFUSED):
        assert len(stub.requests) == 2
        assert_asks_for_the_target(stub, locale)


def test_an_other_day_is_refused_before_the_meaning_check(
    engine: Engine, shelter: uuid.UUID
) -> None:
    source, reply = "Visitors arrive next Sunday morning.", "Pelawat tiba pagi Isnin nanti."

    for stub in run_both(engine, shelter, "en", source, reply, '{"all_supported": true}'):
        assert len(stub.requests) == 1


def test_a_role_can_have_a_name_with_words_of_the_lists(engine: Engine, shelter: uuid.UUID) -> None:
    person = add_person(engine, shelter)
    source = {"role": "Founder of The Dog House", "text": ""}
    job = save_card(engine, shelter, person, source, "en")
    reply: dict[str, str] = {"role": "Pengasas The Dog House"}

    stub = stub_of(reply)
    run(engine, stub_tools(stub), job)

    assert card_of(engine, person)[4] == {**reply, "text": ""}
    assert json.loads(stub.requests[1].user)["translation"] == reply
