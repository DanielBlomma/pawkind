"""B-201 (tester), criteria 1 and 2: each correct day and month is saved, and an other day or month
is refused, also when the model confirms it. The donor then reads the original text.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.b201t import Answers, Model, donor_reads
from tests.dates import DAYS, MONTHS
from tests.translations import (
    GOOD_MS,
    SOURCE,
    add_campaign,
    only_original,
    run_translation,
    stub_tools,
    texts,
)

PARTS = {"en": SOURCE, "ms": GOOD_MS}
BOTH = pytest.mark.parametrize(("locale", "target"), [("en", "ms"), ("ms", "en")])
WALK = {"en": "Every {} the dogs walk in the park.", "ms": "Setiap {} anjing berjalan di taman."}
WASH = {"en": "We wash the dogs in early {}.", "ms": "Kami memandikan anjing pada awal {}."}
# (the sentence, the word) in en and in ms.
INSIDE = [
    {"en": (sentence["en"].format(en), en), "ms": (sentence["ms"].format(ms), ms)}
    for sentence, words in ((WALK, DAYS), (WASH, MONTHS))
    for en, ms in words
]
EACH = pytest.mark.parametrize("pair", INSIDE, ids=[pair["en"][1] for pair in INSIDE])


@BOTH
@EACH
def test_k1_an_about_text_with_the_date_is_saved(
    engine: Engine, shelter: uuid.UUID, pair: dict[str, tuple[str, str]], locale: str, target: str
) -> None:
    (source, source_word), (reply, word) = pair[locale], pair[target]
    answers = {word: (source_word, False)}
    assert donor_reads(engine, shelter, locale, source, reply, answers) == (reply, 2)


@BOTH
@EACH
def test_k1_a_campaign_with_the_date_is_saved(
    engine: Engine, shelter: uuid.UUID, pair: dict[str, tuple[str, str]], locale: str, target: str
) -> None:
    (source, source_word), (reply, word) = pair[locale], pair[target]
    parts = {**PARTS[locale], "story": source}
    campaign = add_campaign(engine, shelter, parts, locale)
    model = Model(parts={**PARTS[target], "story": reply}, answers={word: (source_word, False)})

    run_translation(engine, shelter, campaign, stub_tools(model), parts, locale)

    assert texts(engine, campaign)["story"] == {locale: source, target: reply}


# (the locale, the source, the correct translation, the wrong translation, the answers of the
# model). The model says that each wrong date is the date of the source, so only the rules can
# refuse it.
OTHER: dict[str, tuple[str, str, str, str, Answers]] = {
    "a day": (
        "en",
        "Every Sunday the dogs walk in the park.",
        "Setiap Ahad anjing berjalan di taman.",
        "Setiap Isnin anjing berjalan di taman.",
        {"Ahad": ("Sunday", False), "Isnin": ("Sunday", False)},
    ),
    "a day to en": (
        "ms",
        "Setiap Ahad anjing berjalan di taman.",
        "Every Sunday the dogs walk in the park.",
        "Every Monday the dogs walk in the park.",
        {"Sunday": ("Ahad", False), "Monday": ("Ahad", False)},
    ),
    "a month": (
        "en",
        "We wash the dogs in June.",
        "Kami memandikan anjing pada bulan Jun.",
        "Kami memandikan anjing pada bulan Julai.",
        {"Jun": ("June", False), "Julai": ("June", False)},
    ),
    "a month to en": (
        "ms",
        "Kami memandikan anjing pada bulan Jun.",
        "We wash the dogs in June.",
        "We wash the dogs in July.",
        {"June": ("Jun", False), "July": ("Jun", False)},
    ),
    "a first day": (
        "en",
        "Sunday is our day of rest.",
        "Ahad ialah hari rehat kami.",
        "Isnin ialah hari rehat kami.",
        {"Ahad": ("Sunday", False), "Isnin": ("Sunday", False)},
    ),
    "a first day to en": (
        "ms",
        "Ahad ialah hari rehat kami.",
        "Sunday is our day of rest.",
        "Monday is our day of rest.",
        {"Sunday": ("Ahad", False), "Monday": ("Ahad", False)},
    ),
    "a first month": (
        "en",
        "June is a busy month for us.",
        "Jun ialah bulan yang sibuk untuk kami.",
        "Julai ialah bulan yang sibuk untuk kami.",
        {"Jun": ("June", False), "Julai": ("June", False)},
    ),
    "a first month to en": (
        "ms",
        "Jun ialah bulan yang sibuk untuk kami.",
        "June is a busy month for us.",
        "July is a busy month for us.",
        {"June": ("Jun", False), "July": ("Jun", False)},
    ),
    "the second of two days": (
        "en",
        "We walk the dogs from Monday to Friday.",
        "Kami membawa anjing berjalan dari Isnin hingga Jumaat.",
        "Kami membawa anjing berjalan dari Isnin hingga Khamis.",
        {
            word: (en, False)
            for word, en in (("Isnin", "Monday"), ("Jumaat", "Friday"), ("Khamis", "Friday"))
        },
    ),
    "the first of two days to en": (
        "ms",
        "Kami membawa anjing berjalan dari Isnin hingga Jumaat.",
        "We walk the dogs from Monday to Friday.",
        "We walk the dogs from Tuesday to Friday.",
        {
            word: (ms, False)
            for word, ms in (("Monday", "Isnin"), ("Tuesday", "Isnin"), ("Friday", "Jumaat"))
        },
    ),
}


@pytest.mark.parametrize(
    ("locale", "source", "right", "wrong", "answers"), OTHER.values(), ids=OTHER.keys()
)
def test_k2_the_rules_refuse_only_the_other_date(
    engine: Engine,
    shelter: uuid.UUID,
    locale: str,
    source: str,
    right: str,
    wrong: str,
    answers: Answers,
) -> None:
    assert donor_reads(engine, shelter, locale, source, right, answers) == (right, 2)
    assert donor_reads(engine, shelter, locale, source, wrong, answers) == (None, 1)

    target = "ms" if locale == "en" else "en"
    parts = {**PARTS[locale], "story": source}
    campaign = add_campaign(engine, shelter, parts, locale)
    model = Model(parts={**PARTS[target], "story": wrong}, answers=answers)
    run_translation(engine, shelter, campaign, stub_tools(model), parts, locale)
    assert texts(engine, campaign) == only_original(parts, locale)


# (the source in ms, the correct translation, the translation with a month that the source does not
# have, the answers of the model).
NEW_MONTH: dict[str, tuple[str, str, str, Answers]] = {
    "may in lower case": (
        "Kami buka hingga Jun.",
        "We are open until June.",
        "We are open from may to June.",
        {"June": ("Jun", False)},
    ),
    "march in lower case": (
        "Kami buka hingga Jun.",
        "We are open until June.",
        "We are open from march to June.",
        {"June": ("Jun", False)},
    ),
    "this may": (
        "Kami tutup pada bulan Jun.",
        "We are closed in June.",
        "We are closed this may, in June.",
        {"June": ("Jun", False)},
    ),
    "this march": (
        "Kami tutup pada bulan Jun.",
        "We are closed in June.",
        "We are closed this march, in June.",
        {"June": ("Jun", False)},
    ),
    "May as the first word": (
        "Lawatan ada pada bulan Jun.",
        "Visits are in June.",
        "May visits are in June.",
        {
            "Visits": ("Lawatan", False),
            "May": ("Lawatan", False),
            "June": ("Jun", False),
        },
    ),
}


@pytest.mark.parametrize(
    ("source", "right", "wrong", "answers"), NEW_MONTH.values(), ids=NEW_MONTH.keys()
)
def test_k2_a_new_month_before_the_correct_month_is_refused(
    engine: Engine, shelter: uuid.UUID, source: str, right: str, wrong: str, answers: Answers
) -> None:
    assert donor_reads(engine, shelter, "ms", source, right, answers) == (right, 2)
    assert donor_reads(engine, shelter, "ms", source, wrong, answers)[0] is None


@pytest.mark.parametrize("is_name", [False, True], ids=["ordinary", "name"])
def test_edge_may_we_help_has_the_same_result_as_before(
    engine: Engine, shelter: uuid.UUID, is_name: bool
) -> None:
    source, reply = "Boleh kami bantu?", "May we help?"
    answers = {"May": ("Boleh", is_name)}
    saved = None if is_name else reply
    assert donor_reads(engine, shelter, "ms", source, reply, answers) == (saved, 2)
