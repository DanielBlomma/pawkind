"""B-199 (tester): the claims of texts with hyphen words, and what a donor then reads. The stub
of the model confirms the meaning, so only the rules of the check can refuse a translation here.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.shelter_texts import about_of, run, save_about
from tests.translations import Replies, stub_of, stub_tools
from workflows.translations.first_words import claims

DIRECTIONS = [("en", "ms"), ("ms", "en")]
BOTH = pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
HYPHENS = pytest.mark.parametrize("hyphen", ["-", "\u2010", "\u2011"], ids=["-", "2010", "2011"])
PLAIN = {"en": "We care for old cats.", "ms": "Kami menjaga kucing tua."}
CAT = {"en": "We care for black-and-white cats.", "ms": "Kami menjaga kucing hitam putih."}
CAT_AND_DOG = {
    "en": "We care for black-and-white cats and brown dogs.",
    "ms": "Kami menjaga kucing hitam putih dan anjing perang.",
}
# The separate conjunction and the word with hyphens change places.
DOG_AND_CAT = {
    "en": "We care for brown dogs and black-and-white cats.",
    "ms": "Kami menjaga anjing perang dan kucing hitam putih.",
}
DASH = {
    "en": "We care for black-and-white cats - and brown dogs.",
    "ms": "Kami menjaga kucing hitam putih - dan anjing perang.",
}


def split(text: str) -> list[str]:
    return [claim.text for claim in claims(text)]


def donor_reads(
    engine: Engine, shelter: uuid.UUID, source: str, reply: str, locale: str
) -> tuple[str | None, Replies]:
    """The saved translation of the about text, or None for the original text, and the stub."""
    job = save_about(engine, shelter, source, locale)
    stub = stub_of({"about": reply})
    found = run(engine, stub_tools(stub), job)
    about, about_locale, translation = about_of(engine, shelter)
    assert (about, about_locale) == (source, locale)
    assert found.data["translation"]["error"] == (None if translation else "rejected")
    return translation, stub


@HYPHENS
@pytest.mark.parametrize(
    "text",
    [
        "We care for black-and-white cats",
        "Black-And-White cats need help",
        "Look at our lost-and-found board",
        "They like mix-and-match-or-swap toys",
        "Give a yes-or-no answer",
        "It is a slow-but-sure plan",
        "Kucing hitam-dan-putih tidur",
        "Jawab ya-atau-tidak",
        "Rancangan perlahan-tetapi-pasti",
        "Makan-serta-tidur",
    ],
)
def test_k1_a_text_with_a_hyphen_word_is_one_claim(text: str, hyphen: str) -> None:
    text = text.replace("-", hyphen)
    assert split(f"{text}.") == [text]


@HYPHENS
def test_k1_only_the_separate_conjunction_divides(hyphen: str) -> None:
    for text, parts in (
        (CAT_AND_DOG["en"], ["We care for black-and-white cats", "brown dogs"]),
        (DOG_AND_CAT["en"], ["We care for brown dogs", "black-and-white cats"]),
        (DASH["en"], ["We care for black-and-white cats -", "brown dogs"]),
    ):
        assert split(text.replace("-", hyphen)) == [part.replace("-", hyphen) for part in parts]


@BOTH
@pytest.mark.parametrize("pair", [CAT, CAT_AND_DOG, DOG_AND_CAT, DASH])
def test_k2_the_translation_is_saved(
    engine: Engine, shelter: uuid.UUID, pair: dict[str, str], locale: str, target: str
) -> None:
    translation, stub = donor_reads(engine, shelter, pair[locale], pair[target], locale)
    assert translation == pair[target]
    assert len(stub.requests) == 2


@pytest.mark.parametrize("word", ["and", "but", "or", "dan", "tetapi", "atau", "serta"])
def test_k3_a_conjunction_between_words_divides(word: str) -> None:
    for written in (word, word.upper(), word.capitalize()):
        assert split(f"red cats {written} old dogs.") == ["red cats", "old dogs"]
        assert split(f"red cats,\n{written} old dogs.") == ["red cats,", "old dogs"]
    for dash in ("-", "\u2010", "\u2011", "\u2013", "\u2014"):
        assert split(f"red cats {dash} {word} old dogs.") == [f"red cats {dash}", "old dogs"]


# Only the claims can refuse these replies: they have no new number, place or name. Before B-199,
# the check saved "hitam putih dan menjual anjing perang" for "black-and-white cats".
@BOTH
@pytest.mark.parametrize(
    "added",
    [
        {"en": " and sell brown dogs.", "ms": " dan menjual anjing perang."},
        {"en": " - and sell brown dogs.", "ms": " - dan menjual anjing perang."},
        {"en": " or sell brown dogs.", "ms": " atau menjual anjing perang."},
    ],
    ids=["and", "dash", "or"],
)
@pytest.mark.parametrize("pair", [PLAIN, CAT], ids=["k3-plain", "k1-hyphens"])
def test_an_added_claim_is_refused_by_the_rules(
    engine: Engine,
    shelter: uuid.UUID,
    pair: dict[str, str],
    added: dict[str, str],
    locale: str,
    target: str,
) -> None:
    reply = pair[target].removesuffix(".") + added[target]
    translation, stub = donor_reads(engine, shelter, pair[locale], reply, locale)
    assert translation is None
    assert len(stub.requests) == 1
