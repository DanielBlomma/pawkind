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
    "a vitamin with a capital letter": (
        "Our cats get Vitamin C. Volunteers feed the cats.",
        "Kucing kami diberi Vitamin C. Sukarelawan memberi makan kucing.",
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


# The text before the name, in en and in ms.
BEFORE_A_NAME = {
    "the start of the text": ("", ""),
    "a line break": ("We help the cats\n", "Kami bantu kucing\n"),
    "a unit with a period": ("We need 5 kg. ", "Kami perlu 5 kg. "),
    "a letter that is no initial": (
        "We give the cats vitamin C. ",
        "Kami beri kucing vitamin C. ",
    ),
    "a vitamin with a capital letter": (
        "Our cats get Vitamin C. ",
        "Kucing kami diberi Vitamin C. ",
    ),
    "a colon": ("Note: ", "Nota: "),
    "a colon and a line break": ("We need:\n", "Kami perlu:\n"),
    "a colon and a list": ("We need:\n- ", "Kami perlu:\n- "),
    "a number with a bracket": ("1) ", "1) "),
}
# The source sentence and the reply with the changed name, for each source language.
CHANGED = {
    "en": ("Hope feeds the cats.", "Harapan memberi makan kucing.", "Harapan"),
    "ms": ("Bunga memberi makan kucing.", "Flower feeds the cats.", "Flower"),
}


@pytest.mark.parametrize("locale", ["en", "ms"])
@pytest.mark.parametrize("before", BEFORE_A_NAME.values(), ids=BEFORE_A_NAME.keys())
def test_the_model_finds_a_changed_name_after(
    engine: Engine, shelter: uuid.UUID, before: tuple[str, str], locale: str
) -> None:
    """The model gets the word, gives the correct source word, and says that it is a name."""
    own, other = before if locale == "en" else before[::-1]
    source, reply, name = CHANGED[locale]
    stub = Judge(parts={"about": other + reply}, ordinary=ORDINARY[locale])

    assert about_translation(engine, shelter, own + source, locale, stub) is None
    assert name in stub.asked()


AFTER_AN_INITIAL = (
    "We thank A. {} for the food.",
    "Kami berterima kasih kepada A. {} untuk makanan.",
)


@pytest.mark.parametrize("locale", ["en", "ms"])
def test_a_changed_surname_after_an_initial_is_refused_by_the_rules(
    engine: Engine, shelter: uuid.UUID, locale: str
) -> None:
    """Also when the model makes an error and calls the surname an ordinary word."""
    own, other = AFTER_AN_INITIAL if locale == "en" else AFTER_AN_INITIAL[::-1]
    stub = Judge(parts={"about": other.format("Tan")}, ordinary={"Tan": "Lee"})

    assert about_translation(engine, shelter, own.format("Lee"), locale, stub) is None
    assert len(stub.requests) == 1


# The decision of the orchestrator for B-191: inside a sentence, a capital letter after "and" or
# "dan" is almost always a name. The rules refuse it alone. In lower case the word is saved.
AND = (
    "We feed the cats and {} help the dogs.",
    "Kami memberi makan kucing dan {} membantu anjing.",
)


@pytest.mark.parametrize("locale", ["en", "ms"])
@pytest.mark.parametrize("word", ["lower case", "capital letter", "new name"])
def test_a_word_after_and(engine: Engine, shelter: uuid.UUID, locale: str, word: str) -> None:
    own, other = AND if locale == "en" else AND[::-1]
    source, same = (
        ("volunteers", "sukarelawan") if locale == "en" else ("sukarelawan", "volunteers")
    )
    new = {"lower case": same, "capital letter": same.capitalize(), "new name": "Bella"}[word]
    reply = other.format(new)
    stub = Judge(parts={"about": reply}, ordinary={new: source})

    saved = about_translation(engine, shelter, own.format(source), locale, stub)

    assert (saved, len(stub.requests)) == ((reply, 2) if word == "lower case" else (None, 1))
