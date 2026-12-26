"""B-191: a good translation is saved also when a sentence starts with an ordinary word that no list
has. The model stub confirms the word in the meaning check. A new or changed name is refused, also
as the first word of a sentence, and when the check has no clear reply.
"""

import json
import uuid
from typing import Any

import pytest
from sqlalchemy import Engine

from tests.first_words import SENTENCES, confirming, entry, first, verdict
from tests.shelter_texts import about_of, add_person, card_of, run, save_about, save_card
from tests.translations import (
    GOOD_MS,
    SOURCE,
    SUPPORTED,
    add_campaign,
    only_original,
    run_translation,
    stub_of,
    stub_tools,
    texts,
)
from workflows.translations.check import in_language
from workflows.translations.lists import COMMON

ROLES = {"en": "Cat carer", "ms": "Penjaga kucing"}
PARTS = {"en": SOURCE, "ms": GOOD_MS}
DIRECTIONS = [("en", "ms"), ("ms", "en")]
EN, MS = SENTENCES[0]
GOOD = entry("Sukarelawan", "Volunteers")


def by_language() -> list[dict[str, str]]:
    return [{"en": en, "ms": ms} for en, ms in SENTENCES]


def test_the_sentences_start_with_different_words_that_no_list_has() -> None:
    for locale in ("en", "ms"):
        words = {first(sentence[locale]).lower() for sentence in by_language()}
        assert len(words) == len(SENTENCES) >= 10
        assert not words & COMMON


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_an_about_text_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    for sentence in by_language():
        source, reply = sentence[locale], sentence[target]
        job = save_about(engine, shelter, source, locale)
        stub = confirming({"about": reply}, entry(first(reply), first(source)))

        run(engine, stub_tools(stub), job)

        assert about_of(engine, shelter) == (source, locale, reply)


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_a_team_text_is_saved(engine: Engine, shelter: uuid.UUID, locale: str, target: str) -> None:
    person = add_person(engine, shelter)
    for sentence in by_language():
        source, reply = sentence[locale], sentence[target]
        card = {"role": ROLES[target], "text": reply}
        job = save_card(engine, shelter, person, {"role": ROLES[locale], "text": source}, locale)

        run(engine, stub_tools(confirming(card, entry(first(reply), first(source)))), job)

        assert card_of(engine, person)[4] == card, source


@pytest.mark.parametrize(("locale", "target"), DIRECTIONS)
def test_a_campaign_story_is_saved(
    engine: Engine, shelter: uuid.UUID, locale: str, target: str
) -> None:
    for sentence in by_language():
        source, reply = sentence[locale], sentence[target]
        parts = {**PARTS[locale], "story": source}
        campaign = add_campaign(engine, shelter, parts, locale)
        stub = confirming({**PARTS[target], "story": reply}, entry(first(reply), first(source)))

        run_translation(engine, shelter, campaign, stub_tools(stub), parts, locale)

        assert texts(engine, campaign)["story"] == {locale: source, target: reply}


def test_the_meaning_check_gets_each_first_word_with_its_source(
    engine: Engine, shelter: uuid.UUID
) -> None:
    source = f"{EN} We help. {EN}"
    reply = f"{MS} Kami membantu. {MS}"
    job = save_about(engine, shelter, source, "en")
    stub = confirming({"about": reply}, GOOD, {**GOOD, "position": 2})

    run(engine, stub_tools(stub), job)

    judge = stub.requests[1]
    word = {"word": "Sukarelawan", "source": EN[:-1], "translation": MS[:-1]}
    assert json.loads(judge.user)["first_words"] == [
        {"position": 1, **word},
        {"position": 2, **word},
    ]
    assert judge.schema["required"] == ["all_supported", "first_words"]
    assert about_of(engine, shelter)[2] == reply


# The meaning is confirmed ("all_supported" is true), but the word is not.
NOT_CONFIRMED = {
    "no reply for the word": SUPPORTED,
    "an empty list": verdict(),
    "a name": verdict(entry("Sukarelawan", "Volunteers", True)),
    "a text for false": verdict(entry("Sukarelawan", "Volunteers", "false")),
    "a zero for false": verdict(entry("Sukarelawan", "Volunteers", 0)),
    "an other word": verdict(entry("Pelawat", "Volunteers")),
    "a source word that is not in the source": verdict(entry("Sukarelawan", "Helpers")),
    "an empty source word": verdict(entry("Sukarelawan", "")),
    "a list for the source word": verdict({**GOOD, "source_word": ["Volunteers"]}),
    "an extra field": verdict({**GOOD, "note": "ok"}),
    "a missing field": verdict({key: GOOD[key] for key in ("position", "word", "source_word")}),
    "an other position": verdict({**GOOD, "position": 2}),
    "true for the position": verdict({**GOOD, "position": True}),
    "one entry too many": verdict(GOOD, {**GOOD, "position": 2}),
    "an entry that is no object": '{"all_supported": true, "first_words": ["Sukarelawan"]}',
    "an object for the list": json.dumps({"all_supported": True, "first_words": GOOD}),
    "a meaning that is not confirmed": json.dumps({"all_supported": False, "first_words": [GOOD]}),
}


@pytest.mark.parametrize("reply", NOT_CONFIRMED.values(), ids=NOT_CONFIRMED.keys())
def test_a_word_that_the_model_does_not_confirm_is_refused(
    engine: Engine, shelter: uuid.UUID, reply: str
) -> None:
    job = save_about(engine, shelter, EN, "en")
    stub = stub_of({"about": MS}, reply)

    found = run(engine, stub_tools(stub), job)

    assert len(stub.requests) == 2
    assert found.data["translation"]["error"] == "rejected"
    assert about_of(engine, shelter) == (EN, "en", None)


# (the source, the translation, the entries of the model). The model finds the name, or its reply
# does not agree with the source. In each case, it confirms the meaning.
NAMES: dict[str, tuple[str, str, list[dict[str, Any]]]] = {
    "a new name": (
        "Milo needs rest.",
        "Bella perlu rehat.",
        [entry("Bella", "Milo", True)],
    ),
    "a new name with no source word": (
        "He needs rest.",
        "Bella perlu rehat.",
        [entry("Bella", "Bella")],
    ),
    "a changed name": (
        "Hope feeds the cats.",
        "Harapan memberi makan kucing.",
        [entry("Harapan", "Hope", True)],
    ),
    "a name inside the source sentence": (
        "Each day Hope feeds the cats.",
        "Harapan memberi makan kucing setiap hari.",
        [entry("Harapan", "Hope")],
    ),
    "a name after a title in the source": (
        "Dr. Hope feeds the cats.",
        "Doktor. Harapan memberi makan kucing.",
        [entry("Doktor", "Dr"), entry("Harapan", "Hope", position=2)],
    ),
    "an organisation in capital letters": (
        "SPCA feeds the cats.",
        "Persatuan memberi makan kucing.",
        [entry("Persatuan", "SPCA")],
    ),
    "one name of two first words": (
        "Volunteers feed the cats. Hope feeds the dogs.",
        "Sukarelawan memberi makan kucing. Harapan memberi makan anjing.",
        [GOOD, entry("Harapan", "Hope", True, 2)],
    ),
    "the source word of an other sentence": (
        "Volunteers feed the cats. Hope feeds the dogs.",
        "Sukarelawan memberi makan kucing. Harapan memberi makan anjing.",
        [GOOD, entry("Harapan", "Volunteers", position=2)],
    ),
    "the reply for the first place again": (
        "Hope is an emotion. Hope feeds the cats.",
        "Harapan ialah perasaan. Harapan memberi makan kucing.",
        [entry("Harapan", "Hope"), entry("Harapan", "Hope")],
    ),
    "the letter of the list mark as the source word": (
        "b) Lee feeds the cats.",
        "b) Tan memberi makan kucing.",
        [entry("Tan", "b")],
    ),
    "a new name after a colon": (
        "Today: we feed the cats.",
        "Hari ini: Bella memberi makan kucing.",
        [entry("Bella", "we", True)],
    ),
    "a new name after a colon and a line break": (
        "Today:\nwe feed the cats.",
        "Hari ini:\nBella memberi makan kucing.",
        [entry("Bella", "we", True)],
    ),
    "a changed name after an initial inside a sentence": (
        "We thank A. Lee for the food.",
        "Kami berterima kasih kepada A. Tan untuk makanan.",
        [entry("Tan", "Lee", True)],
    ),
    "a name two times in the source sentence": (
        "Hope feeds the cats of Hope.",
        "Harapan memberi makan kucing.",
        [entry("Harapan", "Hope")],
    ),
    "a source name after a title and a line break": (
        "Dr.\nHope feeds the cats.",
        "Doktor.\nHarapan memberi makan kucing.",
        [entry("Doktor", "Dr"), entry("Harapan", "Hope", position=2)],
    ),
}


@pytest.mark.parametrize(("source", "reply", "entries"), NAMES.values(), ids=NAMES.keys())
def test_a_new_or_changed_name_is_refused(
    engine: Engine,
    shelter: uuid.UUID,
    source: str,
    reply: str,
    entries: list[dict[str, Any]],
) -> None:
    parts = {**SOURCE, "story": source}
    campaign = add_campaign(engine, shelter, parts)
    job = save_about(engine, shelter, source, "en")

    stub = confirming({**GOOD_MS, "story": reply}, *entries)
    story = run_translation(engine, shelter, campaign, stub_tools(stub), parts)
    run(engine, stub_tools(confirming({"about": reply}, *entries)), job)

    assert story.data["translation"]["error"] == "rejected"
    assert texts(engine, campaign) == only_original(parts)
    assert about_of(engine, shelter) == (source, "en", None)


# A new capital word that is not an ordinary first word: the rules refuse it alone.
RULES = {
    "the second word of a name": ("Volunteers feed the cats.", "Siti Aminah memberi makan kucing."),
    "a name after a number": ("12 people feed the cats.", "12 Bella memberi makan kucing."),
    "a name after a place": ("Johor feeds the cats.", "Johor Bella memberi makan kucing."),
    "capital letters": ("Volunteers feed the cats.", "SPCA memberi makan kucing."),
    "a name again in the sentence": ("We feed the cats.", "Bella memberi makan kucing Bella."),
    "a name after dan": ("We feed cats and we feed dogs.", "Kami membantu kucing dan Bella makan."),
    "a name after a title": ("Dr. Lee feeds the cats.", "Dr. Tan memberi makan kucing."),
    "a name after an initial": ("A. Lee feeds the cats.", "A. Rahman memberi makan kucing."),
    "a title and CRLF": ("Dr\r\nLee feeds the cats.", "Dr\r\nTan memberi makan kucing."),
    "a title, a space and a line break": (
        "Dr \nLee feeds the cats.",
        "Dr \nTan memberi makan kucing.",
    ),
    "a title and a line break": ("Dr.\nLee feeds the cats.", "Dr.\nTan memberi makan kucing."),
    "a line break after a title with no period": (
        "Dr\nLee feeds the cats.",
        "Dr\nTan memberi makan kucing.",
    ),
    "an initial and lines": ("A.\n\nLee feeds the cats.", "A.\n\nRahman memberi makan kucing."),
    "an initial after a list mark": (
        "a) A. Lee feeds the cats at home.",
        "a) A. Tan memberi makan kucing di rumah.",
    ),
    "an initial after a name with a hyphen": (
        "Jean-luc A. Lee feeds the cats.",
        "Jean-luc A. Tan memberi makan kucing.",
    ),
    "two initials with a hyphen": (
        "J-P. Lee feeds the cats.",
        "J-P. Tan memberi makan kucing.",
    ),
    "an initial after a name": (
        "Siti A. Lee feeds the cats.",
        "Siti A. Tan memberi makan kucing.",
    ),
    "a short form of an address": ("We are in Kg. Lee.", "Kami di Kg. Tan."),
    "a code before the short form": (
        "We are at Lot B5  KG. Lee.",
        "Kami di Lot B5  KG. Tan.",
    ),
    **{
        f"a code with {sign!a} before the short form": (
            f"We are at Lot B{sign}5 KG. Lee.",
            f"Kami di Lot B{sign}5 KG. Tan.",
        )
        for sign in ("-", "\u2010", "\u2011", "\u2013", "/", ".")
    },
    **{
        f"the code {code} before the short form": (
            f"We are at Lot {code} KG. Lee.",
            f"Kami di Lot {code} KG. Tan.",
        )
        for code in ("1/2/3", "1.2.3", "1,2,3", "2025-01-15")
    },
    "a number before the short form": ("We are at 5 Kg. Lee.", "Kami di 5 Kg. Tan."),
    "dan after a colon": (
        "Today: cats and we play.",
        "Hari ini: kucing dan Bella bermain.",
    ),
    "a semicolon after a colon": (
        "Today: cats; we play.",
        "Hari ini: kucing; Bella bermain.",
    ),
    "a semicolon and a line break": (
        "Today;\nwe feed cats.",
        "Hari ini;\nBella memberi makan kucing.",
    ),
    "dan and a line break": (
        "We help and\nwe feed cats.",
        "Kami membantu dan\nBella makan kucing.",
    ),
    "a name with a hyphen": ("Volunteers feed the cats.", "Siti-Aminah memberi makan kucing."),
}


@pytest.mark.parametrize(("source", "reply"), RULES.values(), ids=RULES.keys())
def test_the_rules_refuse_a_name_before_the_meaning_check(
    engine: Engine, shelter: uuid.UUID, source: str, reply: str
) -> None:
    assert in_language(source, reply, "ms")  # Else the language check refuses, not this rule.
    job = save_about(engine, shelter, source, "en")
    stub = stub_of({"about": reply})

    run(engine, stub_tools(stub), job)

    assert len(stub.requests) == 1
    assert about_of(engine, shelter) == (source, "en", None)


BEFORE = {
    "a line break": ("We help cats\n", "Kami membantu kucing\n"),
    "! after a letter": ("We give vitamin A! ", "Kami memberi vitamin A! "),
    "a letter that is no initial": ("We give vitamin C. ", "Kami memberi vitamin C. "),
    "a unit": ("We need 5 kg. ", "Kami perlu 5 kg. "),
    "a unit after a decimal number": ("We need 5.5  KG. ", "Kami perlu 5.5  KG. "),
    **{
        f"a unit after {amount!a}": (f"We need {amount} kg. ", f"Kami perlu {amount} kg. ")
        for amount in (
            ".5",
            "1/2",
            "1,000",
            "1,000.5",
            "2.5-5",
            "5-10",
            "5\u201010",
            "5\u201110",
            "5\u201310",
        )
    },
    "a unit after two spaces": ("We need 5  kg. ", "Kami perlu 5  kg. "),
    "a unit in capital letters after two spaces": ("We need 5  KG. ", "Kami perlu 5  KG. "),
    "a list number and a quotation mark": ('1) "', '1) "'),
    "a code before a letter": ("We need 5 C. ", "Kami perlu 5 C. "),
    "a unit in capital letters": ("We need 5 KG. ", "Kami perlu 5 KG. "),
    "a unit with one letter": ("We need 5 g. ", "Kami perlu 5 g. "),
    "a colon": ("Today: ", "Hari ini: "),
    "a colon and a list": ("We need:\n- ", "Kami perlu:\n- "),
    "a list number": ("1) ", "1) "),
    "a list number in brackets": ("(2) ", "(2) "),
    "a list letter": ("b) ", "b) "),
    "? after a letter": ("Do we give vitamin A? ", "Adakah kami memberi vitamin A? "),
}


@pytest.mark.parametrize(("source", "reply"), BEFORE.values(), ids=BEFORE.keys())
def test_a_sentence_starts_after(
    engine: Engine, shelter: uuid.UUID, source: str, reply: str
) -> None:
    source, reply = source + EN, reply + MS
    job = save_about(engine, shelter, source, "en")

    before = [entry("Adakah", "we")] if reply.startswith("Adakah") else []
    good = {**GOOD, "position": len(before) + 1}
    run(engine, stub_tools(confirming({"about": reply}, *before, good)), job)

    assert about_of(engine, shelter)[2] == reply


def test_a_part_of_a_hyphen_word_is_an_other_word(engine: Engine, shelter: uuid.UUID) -> None:
    source = "Kanak-kanak melawat Kanak Press dengan anjing."
    reply = "Children visit Kanak Press with the dogs."
    job = save_about(engine, shelter, source, "ms")

    run(engine, stub_tools(confirming({"about": reply}, entry("Children", "Kanak-kanak"))), job)

    assert about_of(engine, shelter)[2] == reply


def test_a_sentence_must_stay_in_its_part_of_the_campaign(
    engine: Engine, shelter: uuid.UUID
) -> None:
    parts = {**SOURCE, "title": f"Help Milo walk again. {EN}"}
    moved = {**GOOD_MS, "story": f"{MS} {GOOD_MS['story']}"}
    campaign = add_campaign(engine, shelter, parts)
    stub = confirming(moved, GOOD)

    run_translation(engine, shelter, campaign, stub_tools(stub), parts)

    assert len(stub.requests) == 1
    assert texts(engine, campaign) == only_original(parts)
