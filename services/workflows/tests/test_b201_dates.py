"""B-201: a translation with the same day or month is saved. The rules refuse an other day or month.
The names that look like a day or a month are in test_b201_names.py.
"""

import json
import uuid

import pytest
from sqlalchemy import Engine

from tests.dates import DAYS, INSIDE, MONTHS, dated
from tests.first_words import confirming, entry
from tests.shelter_texts import about_of, add_person, card_of, run, save_about, save_card
from tests.translations import (
    GOOD_MS,
    SOURCE,
    add_campaign,
    only_original,
    run_translation,
    stub_of,
    stub_tools,
    texts,
)
from workflows.translations.check import adds_a_fact

PARTS = {"en": SOURCE, "ms": GOOD_MS}
ROLES = {"en": "Cat carer", "ms": "Penjaga kucing"}
DIRECTIONS = [("en", "ms"), ("ms", "en")]
ALL = [pair[0] for pair in DAYS + MONTHS]


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_a_campaign_with_each_day_and_month_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    saved = []
    for sentence in INSIDE:
        (source, source_word), (reply, word) = sentence[locale], sentence[target]
        parts = {**PARTS[locale], "story": source}
        campaign = add_campaign(engine, shelter, parts, locale)
        stub = dated({**PARTS[target], "story": reply}, (word, source_word))
        run_translation(engine, shelter, campaign, stub_tools(stub), parts, locale)
        if texts(engine, campaign)["story"] == {locale: source, target: reply}:
            saved.append(sentence["en"][1])
    assert saved == ALL


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_an_about_text_with_each_day_and_month_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    saved = []
    for sentence in INSIDE:
        (source, source_word), (reply, word) = sentence[locale], sentence[target]
        job = save_about(engine, shelter, source, locale)
        run(engine, stub_tools(dated({"about": reply}, (word, source_word))), job)
        if about_of(engine, shelter) == (source, locale, reply):
            saved.append(sentence["en"][1])
    assert saved == ALL


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_a_team_card_with_each_day_and_month_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    person = add_person(engine, shelter)
    saved = []
    for sentence in INSIDE:
        (source, source_word), (reply, word) = sentence[locale], sentence[target]
        card = {"role": ROLES[target], "text": reply}
        job = save_card(engine, shelter, person, {"role": ROLES[locale], "text": source}, locale)
        run(engine, stub_tools(dated(card, (word, source_word))), job)
        if card_of(engine, person)[4] == card:
            saved.append(sentence["en"][1])
    assert saved == ALL


# (the locale of the source, the source, the translation, (word, source word) of each new date).
SAVED = {
    "a day as the first word": (
        "en",
        "Sunday is the best day for a visit.",
        "Ahad ialah hari terbaik untuk lawatan.",
        [("Ahad", "Sunday")],
    ),
    "a day that moves to the start": (
        "ms",
        "Kami tutup pada hari Ahad.",
        "Sunday is a day when we are closed.",
        [("Sunday", "Ahad")],
    ),
    "a month that moves to the start": (
        "ms",
        "Kami tutup pada bulan Mei.",
        "May is a month when we are closed.",
        [("May", "Mei")],
    ),
    "a plural day": (
        "en",
        "We are open on Sundays.",
        "Kami buka pada hari Ahad.",
        [("Ahad", "Sundays")],
    ),
    "a plural day in the translation": (
        "ms",
        "Kami buka pada hari Ahad.",
        "We are open on Sundays.",
        [("Sundays", "Ahad")],
    ),
    "days from and to": (
        "en",
        "We are open from Monday to Friday.",
        "Kami buka dari Isnin hingga Jumaat.",
        [("Isnin", "Monday"), ("Jumaat", "Friday")],
    ),
    "days with a hyphen": (
        "en",
        "We are open Monday-Friday.",
        "Kami buka Isnin-Jumaat.",
        [("Isnin", "Monday"), ("Jumaat", "Friday")],
    ),
    "days in two claims": (
        "en",
        "We are open on Saturday and Sunday.",
        "Kami buka pada hari Sabtu dan Ahad.",
        [("Sabtu", "Saturday"), ("Ahad", "Sunday")],
    ),
    "a day and a month in an other sequence": (
        "en",
        "In May we are open each Sunday.",
        "Kami buka setiap Ahad pada bulan Mei.",
        [("Ahad", "Sunday"), ("Mei", "May")],
    ),
    "a day in lower case in the source": (
        "ms",
        "Kami buka pada hari ahad.",
        "We are open on Sunday.",
        [("Sunday", "ahad")],
    ),
    "a full date": (
        "en",
        "We are open on Sunday, 3 May 2026.",
        "Kami buka pada hari Ahad, 3 Mei 2026.",
        [("Ahad", "Sunday"), ("Mei", "May")],
    ),
    "May as an ordinary word": ("ms", "Boleh kami bantu?", "May we help?", [("May", "Boleh")]),
    "May as an ordinary word with a month": (
        "ms",
        "Boleh kami bantu pada bulan Jun?",
        "May we help in June?",
        [("May", "Boleh"), ("June", "Jun")],
    ),
    "May as an ordinary word with the month May": (
        "ms",
        "Boleh kami bantu pada bulan Mei?",
        "May we help in May?",
        [("May", "Boleh"), ("May", "Mei")],
    ),
    "a name that stays the same and a month": (
        "en",
        "We thank June for the help in July.",
        "Pada bulan Julai kami berterima kasih kepada June atas bantuan.",
        [("Julai", "July")],
    ),
    "a name that moves after an ordinary May": (
        "ms",
        "Boleh kami beri makan kepada June pada bulan Mei?",
        "May we, in May, feed June?",
        [("May", "Boleh"), ("May", "Mei")],
    ),
    "a name that moves after an ordinary March": (
        "ms",
        "Berarak bersama June pada bulan Mac.",
        "March together in March with June.",
        [("March", "Berarak"), ("March", "Mac")],
    ),
    "a verb after in": (
        "ms",
        "Kucing yang masuk mungkin perlu bantuan pada bulan Jun.",
        "The cats that come in may need help in June.",
        [("may", "mungkin"), ("June", "Jun")],
    ),
    "an ordinary May in the source": (
        "en",
        "May Milo find a home.",
        "Moga Milo akan mendapat rumah.",
        [("Moga", "May")],
    ),
    "a month and may in lower case": (
        "ms",
        "Pada bulan Jun kami boleh bantu.",
        "In June we may help.",
        [("June", "Jun"), ("may", "boleh")],
    ),
    "a month after with": (
        "en",
        "We plan with June as our first month.",
        "Kami merancang dengan Jun sebagai bulan pertama kami.",
        [("Jun", "June")],
    ),
    "a month after dengan": (
        "ms",
        "Kami merancang dengan Jun sebagai bulan pertama kami.",
        "We plan with June as our first month.",
        [("June", "Jun")],
    ),
    "a day after kepada": (
        "ms",
        "Kami tukar hari lawatan daripada Isnin kepada Jumaat.",
        "We change the visit day from Monday to Friday.",
        [("Monday", "Isnin"), ("Friday", "Jumaat")],
    ),
    "a name and the same month": (
        "en",
        "We thank Jun for the plan, with June as our first month.",
        "Kami berterima kasih kepada Jun atas rancangan itu, dengan Jun sebagai bulan pertama.",
        [("Jun", "June")],
    ),
    "a wish with a name and a month": (
        "ms",
        "Semoga Milo akan mendapat rumah pada bulan Jun.",
        "May Milo find a home in June.",
        [("May", "Semoga"), ("June", "Jun")],
    ),
    "a wish after a list mark": (
        "ms",
        "1) Semoga Milo akan mendapat rumah pada bulan Jun.",
        "1) May Milo find a home in June.",
        [("May", "Semoga"), ("June", "Jun")],
    ),
    "a wish for a name with an accent": (
        "ms",
        "Semoga Émilie akan mendapat rumah pada bulan Jun.",
        "May Émilie find a home in June.",
        [("May", "Semoga"), ("June", "Jun")],
    ),
    "a wish for a name in quotation marks": (
        "ms",
        "Semoga \u201cMilo\u201d akan mendapat rumah pada bulan Jun.",
        "May \u201cMilo\u201d find a home in June.",
        [("May", "Semoga"), ("June", "Jun")],
    ),
    "march as a verb after a month": (
        "ms",
        "Kami tunggu hingga Jun untuk berarak.",
        "We wait until June to march.",
        [("June", "Jun"), ("march", "berarak")],
    ),
    "a name and the same month to en": (
        "ms",
        "Kami berterima kasih kepada Jun atas rancangan itu, dengan Jun sebagai bulan pertama.",
        "We thank Jun for the plan, with June as our first month.",
        [("June", "Jun")],
    ),
    "a name in en and the same month": (
        "en",
        "We thank June for the plan, with June as our first month.",
        "Kami berterima kasih kepada June atas rancangan itu, dengan Jun sebagai bulan pertama.",
        [("Jun", "June")],
    ),
    "a wish with a name": (
        "ms",
        "Semoga Milo mendapat rumah.",
        "May Milo find a home.",
        [("May", "Semoga")],
    ),
    "a first month that is unclear": (
        "en",
        "May brings the cats to our home.",
        "Mei membawa kucing ke rumah kami.",
        [("Mei", "May")],
    ),
    "a month after called": (
        "en",
        "We called June our first month.",
        "Kami anggap Jun sebagai bulan pertama kami.",
        [("Jun", "June")],
    ),
    "a month after called, to en": (
        "ms",
        "Kami anggap Jun sebagai bulan pertama kami.",
        "We called June our first month.",
        [("June", "Jun")],
    ),
    "a month after helping": (
        "en",
        "We are helping June flood victims.",
        "Kami membantu mangsa banjir bulan Jun.",
        [("Jun", "June")],
    ),
    "a verb after this": (
        "ms",
        "Ini, sebagai contoh, boleh membantu kucing.",
        "This may, for example, help the cats.",
        [("may", "boleh")],
    ),
    "a verb after this and a month": (
        "ms",
        "Ini, pada bulan Jun, boleh membantu kucing.",
        "This may, in June, help the cats.",
        [("may", "boleh"), ("June", "Jun")],
    ),
    "a verb with no date": (
        "ms",
        "Kucing boleh tidur di pejabat.",
        "The cats may sleep in the office.",
        [("may", "boleh")],
    ),
    "an ordinary May and the month May": (
        "en",
        "May we open in May?",
        "Bolehkah kami buka pada bulan Mei?",
        [("Bolehkah", "May"), ("Mei", "May")],
    ),
    "March as an ordinary word": (
        "ms",
        "Berarak bersama kami pada hari Ahad.",
        "March with us on Sunday.",
        [("March", "Berarak"), ("Sunday", "Ahad")],
    ),
}


@pytest.mark.parametrize(("locale", "source", "reply", "pairs"), SAVED.values(), ids=SAVED.keys())
def test_a_correct_date_is_saved(
    engine: Engine,
    shelter: uuid.UUID,
    locale: str,
    source: str,
    reply: str,
    pairs: list[tuple[str, str]],
) -> None:
    job = save_about(engine, shelter, source, locale)
    stub = dated({"about": reply}, *pairs)

    run(engine, stub_tools(stub), job)

    assert about_of(engine, shelter) == (source, locale, reply)
    asked = json.loads(stub.requests[1].user)["first_words"]
    assert [found["word"] for found in asked] == [word for word, _ in pairs]


# Each source word that such a word can translate has its letters, so the meaning check gets no word
# to confirm.
SAME_NAME = {
    "June moves": (
        "We thank June for help in April.",
        "Pada bulan April kami berterima kasih kepada June atas bantuan.",
    ),
    "April moves": (
        "We thank April for help in September.",
        "Pada bulan September kami berterima kasih kepada April atas bantuan.",
    ),
}


@pytest.mark.parametrize(("source", "reply"), SAME_NAME.values(), ids=SAME_NAME.keys())
def test_a_name_that_is_a_month_stays_the_same(
    engine: Engine, shelter: uuid.UUID, source: str, reply: str
) -> None:
    job = save_about(engine, shelter, source, "en")

    run(engine, stub_tools(stub_of({"about": reply})), job)

    assert about_of(engine, shelter)[2] == reply


# (the source, the translation, the wrong source word of the first word).
WRONG_SOURCE = {
    "a day": ("Kami tutup pada hari Ahad.", "Sunday is a day when we are closed.", "Kami"),
    "a clear May for an ordinary word": (
        "May is the month when we open.",
        "Moga kami buka.",
        "May",
    ),
    "a clear March for an ordinary word": ("March is when we open.", "Moga kami buka.", "March"),
    "a month for an ordinary May": ("Jun kami buka.", "May we open.", "Jun"),
    "a month": ("Kami tutup pada bulan Mei.", "May is a month when we are closed.", "Kami"),
}


@pytest.mark.parametrize(
    ("source", "reply", "wrong"), WRONG_SOURCE.values(), ids=WRONG_SOURCE.keys()
)
def test_a_date_with_an_ordinary_source_word_is_refused(
    engine: Engine, shelter: uuid.UUID, source: str, reply: str, wrong: str
) -> None:
    job = save_about(engine, shelter, source, "en" if "Moga" in reply else "ms")
    stub = dated({"about": reply}, (reply.split()[0], wrong))

    run(engine, stub_tools(stub), job)

    assert len(stub.requests) == 2
    assert about_of(engine, shelter)[2] is None


@pytest.mark.parametrize("word", ["may", "march"])
def test_a_lower_case_month_with_no_date_is_a_question(
    engine: Engine, shelter: uuid.UUID, word: str
) -> None:
    source, reply = "Kami tutup untuk anda.", f"We are closed for the whole of {word}."
    job = save_about(engine, shelter, source, "ms")
    # The model says that the word is a month: its reply has no ordinary source word.
    stub = confirming({"about": reply}, entry(word, word))

    found = run(engine, stub_tools(stub), job)

    assert [w["word"] for w in json.loads(stub.requests[1].user)["first_words"]] == [word]
    assert found.data["translation"]["error"] == "rejected"


@pytest.mark.parametrize("word", ["may", "march"])
def test_a_lower_case_month_next_to_a_month_is_a_question(
    engine: Engine, shelter: uuid.UUID, word: str
) -> None:
    source, reply = (
        "Kami tutup pada bulan Jun.",
        f"We are closed all of {word}, then again in June.",
    )
    job = save_about(engine, shelter, source, "ms")
    stub = dated({"about": reply}, ("June", "Jun"))

    found = run(engine, stub_tools(stub), job)

    asked = json.loads(stub.requests[1].user)["first_words"]
    assert [w["word"] for w in asked] == [word, "June"]
    assert found.data["translation"]["error"] == "rejected"


def test_may_in_the_source_asks_nothing_new(engine: Engine, shelter: uuid.UUID) -> None:
    job = save_about(engine, shelter, "May we help?", "en")
    stub = stub_of({"about": "Boleh kami bantu?"})

    run(engine, stub_tools(stub), job)

    assert "first_words" not in json.loads(stub.requests[1].user)
    assert about_of(engine, shelter)[2] == "Boleh kami bantu?"


@pytest.mark.parametrize("words", [DAYS, MONTHS], ids=["days", "months"])
def test_the_rules_refuse_each_other_day_and_month(words: list[tuple[str, str]]) -> None:
    for (en, ms), (other_en, other_ms) in ((a, b) for a in words for b in words if a != b):
        assert adds_a_fact(f"We are open in {en}.", f"Kami buka pada {other_ms}.")
        assert adds_a_fact(f"Kami buka pada {ms}.", f"We are open in {other_en}.")
        assert adds_a_fact(f"{en} is busy.", f"{other_ms} sibuk.")
        assert adds_a_fact(f"{ms} sibuk.", f"{other_en} is busy.")
        assert adds_a_fact(f"Kami buka pada {ms}.", f"{other_en} is busy.")


# The rules refuse these texts, so the meaning check does not run.
OTHER = {
    "an other day": ("en", "We are open on Sunday.", "Kami buka pada hari Isnin."),
    "an other day to en": ("ms", "Kami buka pada hari Isnin.", "We are open on Sunday."),
    "an other first day": ("en", "Sunday is a day for you.", "Isnin ialah hari untuk anda."),
    "an other first month": ("ms", "Jun ialah bulan untuk anda.", "May is a month for you."),
    "a month for a day": ("ms", "Ahad ialah hari untuk anda.", "May is a day for you."),
    "a new day": ("en", "We are open for you.", "Kami buka untuk anda pada hari Ahad."),
    "days that change places": (
        "en",
        "We are open to you from Monday to Friday.",
        "Kami buka untuk anda dari Jumaat hingga Isnin.",
    ),
    "a day two times": (
        "en",
        "We are open to you from Monday to Friday.",
        "Kami buka untuk anda dari Isnin hingga Isnin.",
    ),
    "the day of an other claim": (
        "en",
        "We feed cats on Sunday and we feed dogs on Monday.",
        "Kami memberi makan kucing pada Isnin dan kami memberi makan anjing pada Ahad.",
    ),
    "an other day in lower case": ("ms", "Kami buka pada hari Ahad.", "We are open on monday."),
    "a short form": ("en", "We are open on Mon.", "Kami buka pada hari Isnin."),
    "a month for an ordinary May": (
        "en",
        "May we open in June?",
        "Bolehkah kami buka pada bulan Mei?",
    ),
    "a month for an ordinary May alone": (
        "en",
        "May we help you?",
        "Kami membantu anda pada bulan Mei.",
    ),
    "a month for an ordinary March": (
        "en",
        "March with us and help the cats.",
        "Mac bersama kami dan bantu kucing.",
    ),
    "an other month in lower case": (
        "ms",
        "Kami hanya buka pada bulan Jun.",
        "We are only open in may.",
    ),
    "a new month in lower case": ("ms", "Kami hanya buka untuk anda.", "We are only open in may."),
    "a new month before the month": (
        "ms",
        "Kami buka untuk anda pada bulan Jun.",
        "May is when we open to you in June.",
    ),
    "a month for a verb after in": (
        "en",
        "The cats that come in may need help in June.",
        "Kucing yang masuk mungkin perlu bantuan pada bulan Mei.",
    ),
    "a new month before an ordinary word": (
        "ms",
        "Kami buka pada bulan Jun.",
        "In early may we prepare to open in June.",
    ),
    "days that change places and one stays": (
        "en",
        "We open from Monday to Friday.",
        "Kami buka dari Jumaat hingga Monday.",
    ),
    "days that change places and one stays to en": (
        "ms",
        "Kami buka dari Isnin hingga Jumaat.",
        "We open from Friday to Isnin.",
    ),
    "months that change places and one stays": (
        "en",
        "We open from June to July.",
        "Kami buka dari Julai hingga June.",
    ),
    "dates that change places after with": (
        "en",
        "With June 3 as our start date, we finish on July 4.",
        "Pada 4 Julai kami mula, dengan June 3 sebagai tarikh akhir.",
    ),
    "a name for the other month": (
        "en",
        "We thank June for help in July.",
        "Kami berterima kasih atas bantuan pada bulan Jun.",
    ),
    "a name for an other month with the same letters": (
        "en",
        "We thank April for help in September.",
        "Kami berterima kasih atas bantuan pada bulan April.",
    ),
    "a name for an other month to en": (
        "ms",
        "Kami bantu April pada bulan September.",
        "We help the cats in April.",
    ),
    "a month for a name with the same letters": (
        "en",
        "We feed the cats in April.",
        "Kami bantu April.",
    ),
    "a month for a new name": ("en", "We help the cats in June.", "Kami bantu Jun."),
    # A safe refusal: "may" in lower case can be a verb.
    "a month in lower case in the source": (
        "en",
        "We are open in may.",
        "Kami buka pada bulan Mei.",
    ),
    "a new month may before the month": (
        "ms",
        "Kami buka hingga Jun.",
        "We are open from may to June.",
    ),
    "a new month march before the month": (
        "ms",
        "Kami buka hingga Jun.",
        "We are open march to June.",
    ),
    "a new month march after the month": (
        "ms",
        "Kami buka mulai Jun.",
        "We are open from June to march.",
    ),
    "a new month march after a dash": (
        "ms",
        "Kami buka mulai Jun.",
        "We are open June\u2013march.",
    ),
    "a new month after the month": ("ms", "Kami buka dari Jun.", "We are open from June to may."),
    "a new month after this, alone": (
        "ms",
        "Kami tutup untuk anda.",
        "We are closed to you this may.",
    ),
    "a new month alone": ("ms", "Kami buka untuk anda.", "We are open to you from may."),
    "a new first month before the month": (
        "ms",
        "Lawatan ada pada bulan Jun.",
        "May visits are in June.",
    ),
    "a new first month before a day": (
        "ms",
        "Lawatan ada pada hari Ahad.",
        "May visits are on Sunday.",
    ),
    "may in lower case": ("en", "We may help the cats.", "Kami membantu kucing pada Mei."),
}


@pytest.mark.parametrize(("locale", "source", "reply"), OTHER.values(), ids=OTHER.keys())
def test_an_other_date_is_refused_before_the_meaning_check(
    engine: Engine, shelter: uuid.UUID, locale: str, source: str, reply: str
) -> None:
    target = "ms" if locale == "en" else "en"
    parts = {**PARTS[locale], "story": source}
    campaign = add_campaign(engine, shelter, parts, locale)
    job = save_about(engine, shelter, source, locale)
    story, about = stub_of({**PARTS[target], "story": reply}), stub_of({"about": reply})

    found = run_translation(engine, shelter, campaign, stub_tools(story), parts, locale)
    run(engine, stub_tools(about), job)

    assert adds_a_fact(source, reply)  # Else an other rule refuses, for example the language.
    assert found.data["translation"]["error"] == "rejected"
    assert (len(story.requests), len(about.requests)) == (1, 1)
    assert texts(engine, campaign) == only_original(parts, locale)
    assert about_of(engine, shelter) == (source, locale, None)


# (the source role in ms, the role in en, the source word, True when it is saved).
CARDS = {
    "the same day": ("Pembantu Ahad", "Sunday helper", "Ahad", True),
    "the same month": ("Pembantu Mei", "May helper", "Mei", True),
    "an other month": ("Pembantu Jun", "May helper", "Jun", False),
    "an other day": ("Pembantu Ahad", "Monday helper", "Ahad", False),
}


@pytest.mark.parametrize(
    ("source", "role", "source_word", "saved"), CARDS.values(), ids=CARDS.keys()
)
def test_a_role_with_a_date(
    engine: Engine, shelter: uuid.UUID, source: str, role: str, source_word: str, saved: bool
) -> None:
    person = add_person(engine, shelter)
    job = save_card(engine, shelter, person, {"role": source, "text": ""}, "ms")
    stub = dated({"role": role}, (role.split()[0], source_word))

    run(engine, stub_tools(stub), job)

    assert len(stub.requests) == (2 if saved else 1)
    assert card_of(engine, person)[4] == ({"role": role, "text": ""} if saved else None)
