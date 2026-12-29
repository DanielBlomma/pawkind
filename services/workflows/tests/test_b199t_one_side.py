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


@BOTH
def test_a_new_number_in_the_separate_words_is_refused(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    wrong = {
        "en": "The cats stay for a two-or-four-day rest.",
        "ms": "Kucing tinggal untuk rehat dua atau empat hari.",
    }
    source = PAIRS["two-or-three-day"][locale]
    translation, stub = donor_reads(engine, shelter, source, wrong[target], locale)
    assert translation is None
    assert len(stub.requests) == 1
