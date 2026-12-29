"""B-201: a day or a month can be the name of a person or an animal. The meaning check finds the
name, and a changed name is refused.
"""

import json
import uuid
from typing import Any

import pytest
from sqlalchemy import Engine

from tests.dates import dated
from tests.first_words import confirming, entry
from tests.shelter_texts import about_of, run, save_about
from tests.translations import (
    GOOD_MS,
    SOURCE,
    Replies,
    add_campaign,
    only_original,
    run_translation,
    stub_of,
    stub_tools,
    texts,
)

PARTS = {"en": SOURCE, "ms": GOOD_MS}
# (the locale of the source, the source, the translation, the changed name, the name).
NAMES = {
    "Mei to May": ("ms", "Kami sayang Mei.", "We love May.", "May", "Mei"),
    "May to Mei": ("en", "We love May.", "Kami sayang Mei.", "Mei", "May"),
    "June to Jun": (
        "en",
        "Each day June needs food.",
        "Setiap hari Jun perlu makan.",
        "Jun",
        "June",
    ),
    "Khamis to Thursday": ("ms", "Kami cari Khamis.", "We find Thursday.", "Thursday", "Khamis"),
    "the verb may in the source": (
        "en",
        "Our cat Mei may need a home.",
        "Kucing kami May mungkin perlu rumah.",
        "May",
        "Mei",
    ),
    "Mei to May after kepada": (
        "ms",
        "Kami berterima kasih kepada Mei.",
        "We thank May.",
        "May",
        "Mei",
    ),
    "May to Mei after thank": (
        "en",
        "We thank May.",
        "Kami berterima kasih kepada Mei.",
        "Mei",
        "May",
    ),
    "June to Jun after thank": (
        "en",
        "We thank June.",
        "Kami berterima kasih kepada Jun.",
        "Jun",
        "June",
    ),
    "Khamis to Thursday after bantu": (
        "ms",
        "Kami bantu Khamis.",
        "We help Thursday.",
        "Thursday",
        "Khamis",
    ),
    "a first word": ("ms", "Mei perlu rehat.", "May needs rest.", "May", "Mei"),
}


def replies(translated: dict[str, str], word: str, name: str) -> dict[str, Replies]:
    """In each reply, the model confirms the meaning, but not that the word is no name."""
    values: dict[str, Any] = {"a name": True, "a text for false": "false"}
    return {
        **{key: dated(translated, (word, name), is_name=value) for key, value in values.items()},
        "no entry": stub_of(translated),
        "an other source word": dated(translated, (word, "Milo")),
    }


@pytest.mark.parametrize(
    ("locale", "source", "reply", "word", "name"), NAMES.values(), ids=NAMES.keys()
)
def test_a_changed_name_is_refused(
    engine: Engine,
    shelter: uuid.UUID,
    locale: str,
    source: str,
    reply: str,
    word: str,
    name: str,
) -> None:
    target = "ms" if locale == "en" else "en"
    parts = {**PARTS[locale], "story": source}
    for key, stub in replies({**PARTS[target], "story": reply}, word, name).items():
        campaign = add_campaign(engine, shelter, parts, locale)
        found = run_translation(engine, shelter, campaign, stub_tools(stub), parts, locale)
        assert found.data["translation"]["error"] == "rejected", key
        assert texts(engine, campaign) == only_original(parts, locale), key
    for key, stub in replies({"about": reply}, word, name).items():
        job = save_about(engine, shelter, source, locale)
        found = run(engine, stub_tools(stub), job)
        assert len(stub.requests) == 2, key
        assert found.data["translation"]["error"] == "rejected", key
        assert about_of(engine, shelter) == (source, locale, None), key


# The source has the same letters for an other use: a month and a person. The entries of the model
# are (word, source word, True for a name).
USES = {
    "Mei Ling in May": (
        "en",
        "Mei Ling helps us in May.",
        "May Ling membantu kami pada bulan Mei.",
        [("May", "Mei", True), ("Mei", "May", False)],
    ),
    "May Ling in Mei": (
        "ms",
        "Mei Ling membantu kami pada bulan Mei.",
        "May Ling helps us in May.",
        [("May", "Mei", True), ("May", "Mei", False)],
    ),
    "Jun Ling in June": (
        "en",
        "Jun Ling helps us in June.",
        "June Ling membantu kami pada bulan Jun.",
        [("June", "Jun", True), ("Jun", "June", False)],
    ),
    "a month to a person": (
        "en",
        "We feed the cats in April.",
        "April memberi makan kucing kami.",
        [("April", "April", True)],
    ),
    "a month of a range to a person": (
        "en",
        "We feed the cats from April to June.",
        "April memberi makan kucing kami pada bulan Jun.",
        [("April", "April", True), ("Jun", "June", False)],
    ),
    "a month before a dash to a person": (
        "en",
        "We feed the cats April\u2013June.",
        "April memberi makan kucing kami pada bulan Jun.",
        [("April", "April", True), ("Jun", "June", False)],
    ),
    "Mei Ling after every day": (
        "en",
        "Every day Mei Ling helps us in May.",
        "Setiap hari May Ling membantu kami pada bulan Mei.",
        [("May", "Mei", True), ("Mei", "May", False)],
    ),
    "Mei Ling in early May": (
        "en",
        "Mei Ling helps us in early May.",
        "May Ling membantu kami pada awal Mei.",
        [("May", "Mei", True), ("Mei", "May", False)],
    ),
    "a person and a month change places": (
        "en",
        "Mei helps us throughout May.",
        "Sepanjang Mei, kami dibantu oleh May.",
        [("Sepanjang", "throughout", False), ("Mei", "May", False), ("May", "Mei", True)],
    ),
    "a month to a person after throughout": (
        "en",
        "We feed the cats throughout April.",
        "April memberi makan kucing kami.",
        [("April", "April", True)],
    ),
    "a month to a person with no sign": (
        "en",
        "We feed the cats all April.",
        "April memberi makan kucing kami.",
        [("April", "April", True)],
    ),
    "a month in capital letters": (
        "en",
        "We love APRIL.",
        "Kami sayang April.",
        [("April", "APRIL", True)],
    ),
    "a month to a cat with a name": (
        "ms",
        "Kami memberi makan kucing sepanjang April.",
        "We feed a cat named April.",
        [("April", "April", True)],
    ),
    "a month to a person after bantu": (
        "en",
        "We feed the cats in April.",
        "Kami bantu April.",
        [("April", "April", True)],
    ),
    "a month to a new person": (
        "en",
        "We help the cats in June.",
        "Kami bantu Jun.",
        [("Jun", "June", True)],
    ),
    "a person for an other month": (
        "en",
        "We thank June for help in July.",
        "Kami berterima kasih atas bantuan pada bulan Jun.",
        [("Jun", "June", True)],
    ),
    "a person for an other month with the same letters": (
        "en",
        "We thank April for help in September.",
        "Kami berterima kasih atas bantuan pada bulan April.",
        [("April", "April", True)],
    ),
    "a person for an other month to en": (
        "ms",
        "Kami bantu April pada bulan September.",
        "We help the cats in April.",
        [("April", "April", True)],
    ),
    # A safe refusal of a correct text: no rule reads which Jun is the month.
    "a name and the same month": (
        "en",
        "We thank Jun for the plan, with June as our first month.",
        "Kami berterima kasih kepada Jun atas rancangan itu, dengan Jun sebagai bulan pertama.",
        [("Jun", "Jun", True), ("Jun", "June", False)],
    ),
    "a person to a month": (
        "en",
        "April feeds our cats.",
        "Kami memberi makan kucing pada bulan April.",
        [("April", "April", True)],
    ),
}


@pytest.mark.parametrize(("locale", "source", "reply", "words"), USES.values(), ids=USES.keys())
def test_the_same_letters_with_an_other_use_are_no_proof(
    engine: Engine,
    shelter: uuid.UUID,
    locale: str,
    source: str,
    reply: str,
    words: list[tuple[str, str, bool]],
) -> None:
    job = save_about(engine, shelter, source, locale)
    entries = [entry(*word, position=n) for n, word in enumerate(words, 1)]
    stub = confirming({"about": reply}, *entries)

    run(engine, stub_tools(stub), job)

    asked = json.loads(stub.requests[1].user)["first_words"]
    assert [found["word"] for found in asked] == [word for word, _, _ in words]
    assert about_of(engine, shelter) == (source, locale, None)


KEPT = {
    "after thank": ("We thank May for the help.", "Kami berterima kasih kepada May atas bantuan."),
    "after every day": ("Every day Mei Ling helps us.", "Setiap hari Mei Ling membantu kami."),
    "at an other place": ("Every day Mei Ling helps us.", "Mei Ling membantu kami setiap hari."),
    "after in": ("We believe in Mei.", "Kami percaya pada Mei."),
    "April at the start": ("April is a calm cat.", "April ialah kucing yang tenang."),
    "April one time for two": ("April loves the bed of April.", "April suka katil itu."),
    "after helping": ("Thanks for helping June.", "Terima kasih kerana membantu June."),
    "with days": ("April is here most days.", "April berada di sini hampir setiap hari."),
    "bernama for no sign": (
        "Our dog Mei needs a home.",
        "Anjing kami yang bernama Mei perlu rumah.",
    ),
    "bantu for no sign": ("Give April a home.", "Bantu April mendapat rumah."),
    "after named": ("We feed a cat named April.", "Kami memberi makan kucing bernama April."),
    "after feed": ("We feed June each day.", "Kami memberi makan June setiap hari."),
    "April inside": ("We love April.", "Kami sayang April."),
}


@pytest.mark.parametrize(("source", "reply"), KEPT.values(), ids=KEPT.keys())
def test_a_name_that_stays_the_same_is_saved(
    engine: Engine, shelter: uuid.UUID, source: str, reply: str
) -> None:
    job = save_about(engine, shelter, source, "en")

    run(engine, stub_tools(stub_of({"about": reply})), job)

    assert about_of(engine, shelter)[2] == reply
