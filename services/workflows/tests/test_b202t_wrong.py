"""B-202 (tester), criterion 2 and the edge cases: a reply in the source language, or in a mix of
the two languages, is refused, and so is a new name. The donor then reads the original text.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.b201t import Model
from tests.b202t import (
    COLUMNS,
    FIRST,
    OTHER,
    PARTS,
    ROLES,
    LanguageModel,
    about_after,
    campaign_after,
    card_after,
)
from tests.translations import stub_of

REFUSED = '{"all_supported": false}'
DIRECTIONS = pytest.mark.parametrize("locale", ["en", "ms"])
IN_PART = pytest.mark.parametrize("part", COLUMNS)
SHORT = {"en": "Volunteers love animals.", "ms": "Sukarelawan suka haiwan."}
# (the source language, the reply for SHORT). The reply has a word of the lists: the rules refuse.
LISTED = [
    ("en", "Volunteers love the animals."),
    ("ms", "Sukarelawan sangat suka haiwan."),
    ("en", "Sukarelawan love the haiwan."),
    ("ms", "Volunteers sangat suka animals."),
]
# The reply has no word of the lists: only the meaning check can refuse it.
UNLISTED = [
    ("en", "Volunteers adore animals."),
    ("ms", "Sukarelawan sayang haiwan."),
    ("en", "Volunteers suka haiwan."),
    ("ms", "Sukarelawan love animals."),
]
# A mix for which most of the words of the lists are in the target language: the rules let it pass.
MIX = {
    "en": ("We have a cat.", "Kami ada seekor cat."),
    "ms": ("Kami ada seekor kucing.", "We have a kucing."),
}


def assert_refused(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, reply: str, requests: int | None
) -> None:
    """The about text, the card text and each campaign part keep the original text."""
    other = OTHER[locale]
    card = {"role": ROLES[other], "text": reply}
    models = [LanguageModel(parts=parts, answers=FIRST) for parts in ({"about": reply}, card)]
    assert about_after(engine, shelter, locale, source, models[0]) is None
    assert card_after(engine, shelter, locale, source, models[1]) is None
    for part in COLUMNS:
        models.append(LanguageModel(parts={**PARTS[other], part: reply}, answers=FIRST))
        parts = {**PARTS[locale], part: source}
        assert campaign_after(engine, shelter, locale, parts, models[-1]) is None
    assert requests is None or [len(model.requests) for model in models] == [requests] * 5


@pytest.mark.parametrize(("locale", "reply"), LISTED)
def test_k2_the_rules_refuse_the_wrong_language(
    engine: Engine, shelter: uuid.UUID, locale: str, reply: str
) -> None:
    assert_refused(engine, shelter, locale, SHORT[locale], reply, 1)


@pytest.mark.parametrize(("locale", "reply"), UNLISTED)
def test_k2_a_wrong_language_with_no_listed_word_is_refused(
    engine: Engine, shelter: uuid.UUID, locale: str, reply: str
) -> None:
    assert_refused(engine, shelter, locale, SHORT[locale], reply, None)


@pytest.mark.parametrize(("locale", "reply"), UNLISTED)
def test_the_meaning_check_gets_a_reply_with_no_listed_word(
    engine: Engine, shelter: uuid.UUID, locale: str, reply: str
) -> None:
    assert_refused(engine, shelter, locale, SHORT[locale], reply, 2)


@DIRECTIONS
def test_k2_the_meaning_check_refuses_a_mix(
    engine: Engine, shelter: uuid.UUID, locale: str
) -> None:
    source, reply = MIX[locale]
    about = stub_of({"about": reply}, REFUSED)
    story = stub_of({**PARTS[OTHER[locale]], "story": reply}, REFUSED)
    parts = {**PARTS[locale], "story": source}

    assert about_after(engine, shelter, locale, source, about) is None
    assert campaign_after(engine, shelter, locale, parts, story) is None
    assert [len(stub.requests) for stub in (about, story)] == [2, 2]


@DIRECTIONS
def test_the_prompts_make_the_model_refuse_a_mix(
    engine: Engine, shelter: uuid.UUID, locale: str
) -> None:
    source, reply = MIX[locale]
    assert_refused(engine, shelter, locale, source, reply, 2)


@DIRECTIONS
@IN_PART
@pytest.mark.parametrize("listed", [True, False])
def test_edge_one_campaign_part_stays_in_the_source_language(
    engine: Engine, shelter: uuid.UUID, locale: str, part: str, listed: bool
) -> None:
    source = PARTS[locale] if listed else {**PARTS[locale], part: SHORT[locale]}
    reply = {**PARTS[OTHER[locale]], part: source[part]}
    model = LanguageModel(parts=reply, answers=FIRST)

    assert campaign_after(engine, shelter, locale, source, model) is None


# (the source, the reply with a new name as the first word, the source word that the model gives).
NEW_NAME = {
    "en": ("The animals sleep.", "Bella tidur.", "animals"),
    "ms": ("Haiwan itu tidur.", "Bella sleeps.", "Haiwan"),
}


@DIRECTIONS
def test_edge_a_new_name_with_no_listed_word_is_refused(
    engine: Engine, shelter: uuid.UUID, locale: str
) -> None:
    source, reply, word = NEW_NAME[locale]
    model = Model(parts={"about": reply}, answers={"Bella": (word, True)})
    assert about_after(engine, shelter, locale, source, model) is None


@DIRECTIONS
def test_only_the_name_question_refuses_the_new_name(
    engine: Engine, shelter: uuid.UUID, locale: str
) -> None:
    """The control: the same reply is saved when the model says that the word is no name."""
    source, reply, word = NEW_NAME[locale]
    model = Model(parts={"about": reply}, answers={"Bella": (word, False)})
    assert about_after(engine, shelter, locale, source, model) == reply


@pytest.mark.parametrize(
    ("locale", "reply"),
    [("en", "Sukarelawan suka Bella."), ("ms", "Volunteers love Bella.")],
)
def test_edge_a_new_name_inside_the_sentence_is_refused(
    engine: Engine, shelter: uuid.UUID, locale: str, reply: str
) -> None:
    model = Model(parts={"about": reply}, answers=FIRST)
    assert about_after(engine, shelter, locale, SHORT[locale], model) is None
    assert len(model.requests) == 1
