"""B-191 edge cases (tester): the places where a sentence or a line can start. An ordinary word with
a capital letter is saved there when the model confirms it. A new or changed name is refused there.
After "and" or "dan" inside a sentence, a new capital word is refused before the meaning check.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.b191t import DIRECTIONS, Judge, about_translation

# The ordinary first words, and the source word of each one.
WORDS = {
    "Sukarelawan": "Volunteers",
    "Selimut": "Blankets",
    "Tuala": "Towels",
    "Nota": "Note",
    "Guru": "Teachers",
}
ORDINARY = {"en": WORDS, "ms": {source: word for word, source in WORDS.items()}}

STARTS = {
    "a line break": (
        "We help the cats\nVolunteers feed the cats.",
        "Kami bantu kucing\nSukarelawan memberi makan kucing.",
    ),
    "a unit with a period": (
        "We need 5 kg. Volunteers feed the cats.",
        "Kami perlu 5 kg. Sukarelawan memberi makan kucing.",
    ),
    "a letter that is no initial": (
        "We give the cats vitamin C. Volunteers feed the cats.",
        "Kami beri kucing vitamin C. Sukarelawan memberi makan kucing.",
    ),
    "a colon": (
        "Note: Volunteers feed the cats.",
        "Nota: Sukarelawan memberi makan kucing.",
    ),
    "a colon and a line break": (
        "We need:\nBlankets for the cats\nTowels for the dogs",
        "Kami perlu:\nSelimut untuk kucing\nTuala untuk anjing",
    ),
    "a colon and a list": (
        "We need:\n- Blankets for the cats\n- Towels for the dogs",
        "Kami perlu:\n- Selimut untuk kucing\n- Tuala untuk anjing",
    ),
    "a number with a period": (
        "1. Volunteers feed the cats.\n2. Teachers help the dogs.",
        "1. Sukarelawan memberi makan kucing.\n2. Guru membantu anjing.",
    ),
    "a number with a bracket": (
        "1) Volunteers feed the cats.\n2) Teachers help the dogs.",
        "1) Sukarelawan memberi makan kucing.\n2) Guru membantu anjing.",
    ),
    "a colon, in lower case": (
        "Note: volunteers feed the cats.",
        "Nota: sukarelawan memberi makan kucing.",
    ),
    "and, in lower case": (
        "Volunteers feed the cats and teachers help the dogs.",
        "Sukarelawan memberi makan kucing dan guru membantu anjing.",
    ),
}


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
@pytest.mark.parametrize("pair", STARTS.values(), ids=STARTS.keys())
def test_an_ordinary_word_is_saved_after(
    engine: Engine, shelter: uuid.UUID, pair: tuple[str, str], locale: str, target: str
) -> None:
    source, reply = pair if locale == "en" else pair[::-1]
    stub = Judge(parts={"about": reply}, ordinary=ORDINARY[locale])

    assert about_translation(engine, shelter, source, locale, stub) == reply


# (the source, the reply with a new or changed name). The words of WORDS are ordinary.
NAMES = {
    "a new name first": ("Milo needs rest.", "Bella perlu rehat."),
    "a changed name first": ("Hope feeds the cats.", "Harapan memberi makan kucing."),
    "an ordinary word, then a new name": (
        "Volunteers feed the cats. Milo needs rest.",
        "Sukarelawan memberi makan kucing. Bella perlu rehat.",
    ),
    "a new name in a sentence": (
        "Each day Milo plays with the dogs.",
        "Setiap hari Bella bermain dengan anjing.",
    ),
    "a new name after a colon": ("Note: Milo needs rest.", "Nota: Bella perlu rehat."),
    "a changed name after a colon": (
        "Note: Hope feeds the cats.",
        "Nota: Harapan memberi makan kucing.",
    ),
    "a new name after a line break": (
        "We help the cats\nMilo needs rest.",
        "Kami bantu kucing\nBella perlu rehat.",
    ),
    "a changed name after a line break": (
        "We help the cats\nHope feeds the cats.",
        "Kami bantu kucing\nHarapan memberi makan kucing.",
    ),
    "a list with an ordinary word and a new name": (
        "We need:\nBlankets for the cats\nMilk for Milo",
        "Kami perlu:\nSelimut untuk kucing\nBella perlu susu",
    ),
    "a list with an ordinary word and a changed name": (
        "We need:\n- Blankets for the cats\n- Hope for the dogs",
        "Kami perlu:\n- Selimut untuk kucing\n- Harapan untuk anjing",
    ),
    "a new name after a number and a bracket": ("1) Milo needs rest.", "1) Bella perlu rehat."),
    "a new name after a number in a sentence": (
        "We see 12 people with the cats.",
        "Kami melihat 12 Bella dengan kucing.",
    ),
    "a new name after a unit": (
        "We need 5 kg. Milo needs rest.",
        "Kami perlu 5 kg. Bella perlu rehat.",
    ),
    "a changed name after an initial": (
        "A. Hope feeds the cats.",
        "A. Harapan memberi makan kucing.",
    ),
    "a changed name after Kg. in an address": (
        "We are in Kg. Hope with the cats.",
        "Kami di Kg. Harapan dengan kucing.",
    ),
}


@pytest.mark.parametrize(("source", "reply"), NAMES.values(), ids=NAMES.keys())
def test_a_name_is_refused(engine: Engine, shelter: uuid.UUID, source: str, reply: str) -> None:
    stub = Judge(parts={"about": reply}, ordinary=WORDS)

    assert about_translation(engine, shelter, source, "en", stub) is None


@pytest.mark.parametrize("name", ["Bella", "Sukarelawan"])
def test_a_capital_word_after_dan_is_refused_by_the_rules(
    engine: Engine, shelter: uuid.UUID, name: str
) -> None:
    """The decision of the orchestrator for B-191: here a capital letter is almost always a name."""
    source = "We help the cats and volunteers feed the dogs."
    reply = f"Kami bantu kucing dan {name} memberi makan anjing."
    stub = Judge(parts={"about": reply}, ordinary={name: "volunteers"})

    assert about_translation(engine, shelter, source, "en", stub) is None
    assert len(stub.requests) == 1
