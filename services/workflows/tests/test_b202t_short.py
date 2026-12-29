"""B-202 (tester), criterion 1: a correct short translation is saved when the meaning check
confirms the target language, and the two prompts ask for that language.
"""

import json
import uuid

import pytest
from sqlalchemy import Engine

from tests.b202t import (
    COLUMNS,
    FIRST,
    NAMES,
    OTHER,
    PAIRS,
    PARTS,
    ROLES,
    LanguageModel,
    about_after,
    campaign_after,
    card_after,
    true_condition,
)
from tests.first_words import entry
from tests.translations import stub_of

DIRECTIONS = pytest.mark.parametrize("locale", ["en", "ms"])
EACH = pytest.mark.parametrize("pair", PAIRS, ids=[pair["en"] for pair in PAIRS])
SHORT = PAIRS[1]


@DIRECTIONS
@EACH
def test_k1_a_short_about_text_is_saved(
    engine: Engine, shelter: uuid.UUID, pair: dict[str, str], locale: str
) -> None:
    reply = pair[OTHER[locale]]
    model = LanguageModel(parts={"about": reply}, answers=FIRST)

    assert about_after(engine, shelter, locale, pair[locale], model) == reply
    assert len(model.requests) == 2


@DIRECTIONS
@EACH
def test_k1_a_short_card_text_is_saved(
    engine: Engine, shelter: uuid.UUID, pair: dict[str, str], locale: str
) -> None:
    card = {"role": ROLES[OTHER[locale]], "text": pair[OTHER[locale]]}
    model = LanguageModel(parts=card, answers=FIRST)

    assert card_after(engine, shelter, locale, pair[locale], model) == card


@DIRECTIONS
@EACH
@pytest.mark.parametrize("part", COLUMNS)
def test_k1_a_campaign_with_a_short_part_is_saved(
    engine: Engine, shelter: uuid.UUID, pair: dict[str, str], locale: str, part: str
) -> None:
    source = {**PARTS[locale], part: pair[locale]}
    reply = {**PARTS[OTHER[locale]], part: pair[OTHER[locale]]}
    model = LanguageModel(parts=reply, answers=FIRST)

    assert campaign_after(engine, shelter, locale, source, model) == reply


@DIRECTIONS
def test_edge_a_short_text_that_the_model_does_not_confirm_is_refused(
    engine: Engine, shelter: uuid.UUID, locale: str
) -> None:
    """The reply for the first word is good, so only the false all_supported can refuse the text."""
    reply = SHORT[OTHER[locale]]
    word = reply.split()[0]
    first_words = [entry(word, *FIRST[word])]
    refused = json.dumps({"all_supported": False, "first_words": first_words})
    parts = {**PARTS[locale], "story": SHORT[locale]}
    about = stub_of({"about": reply}, refused)
    story = stub_of({**PARTS[OTHER[locale]], "story": reply}, refused)

    assert about_after(engine, shelter, locale, SHORT[locale], about) is None
    assert campaign_after(engine, shelter, locale, parts, story) is None


@DIRECTIONS
def test_the_two_prompts_ask_for_the_target_language(
    engine: Engine, shelter: uuid.UUID, locale: str
) -> None:
    other = OTHER[locale]
    about = LanguageModel(parts={"about": PAIRS[0][other]}, answers=FIRST)
    campaign = LanguageModel(parts=PARTS[other], answers=FIRST)
    about_after(engine, shelter, locale, PAIRS[0][locale], about)
    campaign_after(engine, shelter, locale, PARTS[locale], campaign)

    for model in (about, campaign):
        condition = true_condition(model.requests[1])
        assert f"in {NAMES[other]}" in condition
        assert f"in {NAMES[locale]}" not in condition
