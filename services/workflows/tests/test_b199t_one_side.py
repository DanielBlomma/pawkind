"""B-199 (tester): a word with hyphens on one side, and separate words with a conjunction on the
other side. This is a known limit: the rules cannot separate these correct translations from an
added claim ("hitam dan anjing"). They refuse them, and the donor reads the original text.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.test_b199t_hyphens import BOTH, donor_reads

PAIRS = {
    "black-and-white": {
        "en": "We care for black-and-white cats.",
        "ms": "Kami menjaga kucing hitam dan putih.",
    },
    "lost-and-found": {
        "en": "We have a lost-and-found board.",
        "ms": "Kami ada papan hilang dan jumpa.",
    },
    "two-or-three-day": {
        "en": "The cats stay for a two-or-three-day rest.",
        "ms": "Kucing tinggal untuk rehat dua atau tiga hari.",
    },
}


@BOTH
@pytest.mark.parametrize("word", PAIRS)
def test_a_translation_with_separate_words_is_refused_by_the_rules(
    engine: Engine, shelter: uuid.UUID, word: str, locale: str, target: str
) -> None:
    pair = PAIRS[word]
    translation, stub = donor_reads(engine, shelter, pair[locale], pair[target], locale)
    assert translation is None
    assert len(stub.requests) == 1


# One claim on each side, so the number check compares the numbers inside the word with hyphens.
STAY = {
    "en": "We care for cats for a two-or-three-day stay.",
    "ms": "Kami menjaga kucing selama dua hingga tiga hari.",
}
OTHER_NUMBER = {
    "en": STAY["en"].replace("three", "four"),
    "ms": STAY["ms"].replace("tiga", "empat"),
}


@BOTH
def test_the_same_numbers_in_a_hyphen_word_are_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    translation, stub = donor_reads(engine, shelter, STAY[locale], STAY[target], locale)
    assert translation == STAY[target]
    assert len(stub.requests) == 2


@BOTH
def test_an_other_number_is_refused_by_the_rules(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    translation, stub = donor_reads(engine, shelter, STAY[locale], OTHER_NUMBER[target], locale)
    assert translation is None
    assert len(stub.requests) == 1
