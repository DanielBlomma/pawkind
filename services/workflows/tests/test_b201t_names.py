"""B-201 (tester), criterion 3: a translation with a new or changed name of a person, an animal or
a place is refused, also next to a day or a month. Each correct translation of the same
source is saved.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.b201t import Answers, donor_reads

# The day and the month with the source word that they translate.
SUNDAY: Answers = {"Ahad": ("Sunday", False), "Sunday": ("Ahad", False)}

# (the locale, the source, the correct translation, the translation with an other name). The
# rules refuse the new name. The cases "no date" have the same result before B-201.
NEW: dict[str, tuple[str, str, str, str]] = {
    "a person, no date": (
        "en",
        "We wash the dogs.",
        "Kami memandikan anjing.",
        "Kami memandikan anjing Bella.",
    ),
    "a person, no date, to en": (
        "ms",
        "Kami memandikan anjing.",
        "We wash the dogs.",
        "We wash the dogs Bella.",
    ),
    "a place, no date": (
        "en",
        "We wash the dogs.",
        "Kami memandikan anjing.",
        "Kami memandikan anjing di Penang.",
    ),
    "a changed animal, no date": (
        "en",
        "We wash the dog Milo.",
        "Kami memandikan anjing Milo.",
        "Kami memandikan anjing Bella.",
    ),
    "a person after a day": (
        "en",
        "We wash the dogs on Sunday.",
        "Kami memandikan anjing pada hari Ahad.",
        "Kami memandikan anjing pada hari Ahad Bella.",
    ),
    "a person after a day, to en": (
        "ms",
        "Kami memandikan anjing pada hari Ahad.",
        "We wash the dogs on Sunday.",
        "We wash the dogs on Sunday Bella.",
    ),
    "a place after a day": (
        "en",
        "We wash the dogs on Sunday.",
        "Kami memandikan anjing pada hari Ahad.",
        "Kami memandikan anjing pada hari Ahad di Penang.",
    ),
    "a changed animal after a day": (
        "en",
        "Every Sunday Milo walks in the park.",
        "Setiap Ahad Milo berjalan di taman.",
        "Setiap Ahad Bella berjalan di taman.",
    ),
}


@pytest.mark.parametrize(("locale", "source", "right", "wrong"), NEW.values(), ids=NEW.keys())
def test_k3_the_rules_refuse_a_new_name(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, right: str, wrong: str
) -> None:
    assert donor_reads(engine, shelter, locale, source, right, SUNDAY) == (right, 2)
    assert donor_reads(engine, shelter, locale, source, wrong, SUNDAY) == (None, 1)


# The model knows each name, and says so when the worker asks. (the locale, the source, the correct
# translation, the translation with the changed name, the answers for each of the two).
CHANGED: dict[str, tuple[str, str, str, str, Answers, Answers]] = {
    "Mei to May, no date": (
        "en",
        "We love Mei.",
        "Kami sayang Mei.",
        "Kami sayang May.",
        {"Mei": ("Mei", True)},
        {"May": ("Mei", True)},
    ),
    "May to Mei, no date": (
        "en",
        "We love May.",
        "Kami sayang May.",
        "Kami sayang Mei.",
        {"May": ("May", True)},
        {"Mei": ("May", True)},
    ),
    "Mei to May, no date, to en": (
        "ms",
        "Kami sayang Mei.",
        "We love Mei.",
        "We love May.",
        {"Mei": ("Mei", True)},
        {"May": ("Mei", True)},
    ),
    "Mei Ling in May": (
        "en",
        "Mei Ling helps us in May.",
        "Mei Ling membantu kami pada bulan Mei.",
        "May Ling membantu kami pada bulan Mei.",
        {"Mei": ("May", False)},
        {"May": ("Mei", True), "Mei": ("May", False)},
    ),
    "May Ling in Mei, to en": (
        "ms",
        "May Ling membantu kami pada bulan Mei.",
        "May Ling helps us in May.",
        "Mei Ling helps us in May.",
        {"May": ("Mei", False)},
        {"Mei": ("May", True), "May": ("Mei", False)},
    ),
    "Jun Ling in June": (
        "en",
        "Jun Ling helps us in June.",
        "Jun Ling membantu kami pada bulan Jun.",
        "June Ling membantu kami pada bulan Jun.",
        {"Jun": ("June", False)},
        {"June": ("Jun", True), "Jun": ("June", False)},
    ),
    "the cat Mei and the verb may": (
        "en",
        "Our cat Mei may need a home.",
        "Kucing kami Mei mungkin perlu rumah.",
        "Kucing kami May mungkin perlu rumah.",
        {},
        {"May": ("Mei", True)},
    ),
    "the month April to a person": (
        "en",
        "We feed the cats in April.",
        "Kami memberi makan kucing pada bulan April.",
        "April memberi makan kucing kami.",
        {"April": ("April", False)},
        {"April": ("April", True)},
    ),
}


@pytest.mark.parametrize(
    ("locale", "source", "right", "wrong", "answers", "wrong_answers"),
    CHANGED.values(),
    ids=CHANGED.keys(),
)
def test_k3_a_changed_name_is_refused(
    engine: Engine,
    shelter: uuid.UUID,
    locale: str,
    source: str,
    right: str,
    wrong: str,
    answers: Answers,
    wrong_answers: Answers,
) -> None:
    assert donor_reads(engine, shelter, locale, source, right, answers) == (right, 2)
    assert donor_reads(engine, shelter, locale, source, wrong, wrong_answers)[0] is None


# A name can come after a word that often comes before a date: "setiap hari" (every day), "on" and
# "pada". (the source in en, the translation with the changed name, the correct answers).
AFTER_A_DATE_WORD: dict[str, tuple[str, str, Answers]] = {
    "every day Mei Ling": (
        "Every day Mei Ling helps us in May.",
        "Setiap hari May Ling membantu kami pada bulan Mei.",
        {"May": ("Mei", True), "Mei": ("May", False)},
    ),
    "every day Jun Ling": (
        "Every day Jun Ling helps us in June.",
        "Setiap hari June Ling membantu kami pada bulan Jun.",
        {"June": ("Jun", True), "Jun": ("June", False)},
    ),
    "rely on Mei": (
        "We rely on Mei in May.",
        "Kami bergantung pada May pada bulan Mei.",
        {"May": ("Mei", True), "Mei": ("May", False)},
    ),
}


@pytest.mark.parametrize(
    ("source", "wrong", "answers"), AFTER_A_DATE_WORD.values(), ids=AFTER_A_DATE_WORD.keys()
)
def test_k3_a_changed_name_after_a_date_word_is_refused(
    engine: Engine, shelter: uuid.UUID, source: str, wrong: str, answers: Answers
) -> None:
    assert donor_reads(engine, shelter, "en", source, wrong, answers)[0] is None


# The name stays the same after such a word. (the source in en, the correct translation, the correct
# answers of the model). The model knows the name, and says so when the worker asks.
KEPT: dict[str, tuple[str, str, Answers]] = {
    "every day Mei Ling, no date": (
        "Every day Mei Ling helps us.",
        "Setiap hari Mei Ling membantu kami.",
        {"Mei": ("Mei", True)},
    ),
    "every day Jun Ling, no date": (
        "Every day Jun Ling helps us.",
        "Setiap hari Jun Ling membantu kami.",
        {"Jun": ("Jun", True)},
    ),
    "every day Mei Ling in June": (
        "Every day Mei Ling helps us in June.",
        "Setiap hari Mei Ling membantu kami pada bulan Jun.",
        {"Mei": ("Mei", True), "Jun": ("June", False)},
    ),
    "every day Jun Ling in May": (
        "Every day Jun Ling helps us in May.",
        "Setiap hari Jun Ling membantu kami pada bulan Mei.",
        {"Jun": ("Jun", True), "Mei": ("May", False)},
    ),
    "rely on Mei in June": (
        "We rely on Mei in June.",
        "Kami bergantung pada Mei pada bulan Jun.",
        {"Mei": ("Mei", True), "Jun": ("June", False)},
    ),
}


@pytest.mark.parametrize(("source", "right", "answers"), KEPT.values(), ids=KEPT.keys())
def test_edge_a_name_that_stays_the_same_after_a_date_word_is_saved(
    engine: Engine, shelter: uuid.UUID, source: str, right: str, answers: Answers
) -> None:
    assert donor_reads(engine, shelter, "en", source, right, answers) == (right, 2)


# In the translation, "bernama", "named" or "bantu" shows that the word is a name. In the source, no
# word shows it. (the locale, the source, the translation with the name in place of {}).
NAMED = {
    "to ms": ("en", "Our dog Mei needs a home.", "Anjing kami yang bernama {} memerlukan rumah."),
    "to en": ("ms", "Kucing kami Mei memerlukan rumah.", "Our cat named {} needs a home."),
    "help": ("en", "Give Mei a home.", "Bantu {} mendapat rumah."),
}


@pytest.mark.parametrize(("locale", "source", "reply"), NAMED.values(), ids=NAMED.keys())
def test_k3_only_the_same_name_is_saved_after_a_name_word(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, reply: str
) -> None:
    right, wrong = reply.format("Mei"), reply.format("May")
    answers: Answers = {"Mei": ("Mei", True), "May": ("Mei", True)}
    assert donor_reads(engine, shelter, locale, source, wrong, answers)[0] is None
    assert donor_reads(engine, shelter, locale, source, right, answers) == (right, 2)
