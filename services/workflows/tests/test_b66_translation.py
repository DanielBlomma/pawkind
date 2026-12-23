"""B-66 task 2: the AI translation of a campaign, with a model stub (never the paid model).

The four cases: a good translation is saved in the campaign; a translation with a new fact, a
reply with the wrong structure and a model failure leave only the original text, and the job
records the failure.
"""

import json
import uuid
from typing import Any

import pytest
from sqlalchemy import Engine, Row

from tests.drafts import Stub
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
from workflows.drafts.model import ModelError

NEW_FACTS = {
    "number": {**GOOD_MS, "story": GOOD_MS["story"].replace("2 tahun", "3 tahun")},
    "number word": {**GOOD_MS, "need": "RM 1,200 membayar untuk pembedahan Milo dan tiga ubat."},
    "name": {**GOOD_MS, "story": GOOD_MS["story"] + " Dr Tan merawat Milo."},
    "name first in a sentence": {**GOOD_MS, "story": "Bella perlu rehat. " + GOOD_MS["story"]},
    "place": {**GOOD_MS, "story": GOOD_MS["story"] + " Milo tinggal di Penang."},
    "medical fact": {**GOOD_MS, "story": GOOD_MS["story"] + " Milo juga ada kanser."},
    "negation": {**GOOD_MS, "story": GOOD_MS["story"].replace("perlu", "tidak perlu")},
    "place in lower case": {
        **GOOD_MS,
        "story": GOOD_MS["story"].replace("tahun", "tahun di selangor"),
    },
}
# Fix of the buddy: a negation that moves to an other claim.
TWO_CLAIMS = {**SOURCE, "story": "Milo needs surgery and does not need a vaccine."}
MOVED_NEGATION = {**GOOD_MS, "story": "Milo tidak perlu pembedahan dan perlu vaksin."}
RIGHT_NEGATION = {**GOOD_MS, "story": "Milo perlu pembedahan dan tidak perlu vaksin."}
TOO_LONG = "a" * 1001
WRONG_STRUCTURES = {
    "not JSON": "Bantu Milo berjalan semula",
    "a list": json.dumps([GOOD_MS["title"], GOOD_MS["story"], GOOD_MS["need"]]),
    "an extra field": json.dumps({**GOOD_MS, "note": "Diterjemah"}),
    "a missing part": json.dumps({"title": GOOD_MS["title"], "story": GOOD_MS["story"]}),
    "an empty part": json.dumps({**GOOD_MS, "need": "   "}),
    "a part longer than a story": json.dumps({**GOOD_MS, "story": TOO_LONG}),
    "a number as a part": json.dumps({**GOOD_MS, "title": 7}),
    # The first "story" is a number; a parser that keeps only the last field would not see it.
    "a field two times": json.dumps(GOOD_MS).replace('"story": ', '"story": 7, "story": '),
}
FAILURES = [
    (ModelError("failed"), "failed"),
    (ModelError("timeout"), "timeout"),
    (RuntimeError("the provider broke"), "failed"),
]


def test_a_good_translation_is_saved_in_the_campaign(engine: Engine, shelter: uuid.UUID) -> None:
    campaign = add_campaign(engine, shelter)
    stub = stub_of(GOOD_MS)

    job = run_translation(engine, shelter, campaign, stub_tools(stub))

    record = job.data["translation"]
    assert (job.state, record["error"], record["parts"]) == ("succeeded", None, GOOD_MS)
    assert (record["model"], record["tokens"], record["prompt_version"]) == (
        "stub-model",
        84,
        "translation-v2",
    )
    assert texts(engine, campaign) == {
        "name": {"en": SOURCE["title"], "ms": GOOD_MS["title"]},
        "story": {"en": SOURCE["story"], "ms": GOOD_MS["story"]},
        "purpose": {"en": SOURCE["need"], "ms": GOOD_MS["need"]},
    }
    # Only the parts go to the model, as JSON data, from English to Malay. Then the meaning
    # check gets the source and the translation.
    request, judge = stub.requests
    assert json.loads(request.user) == SOURCE
    assert "from English to Bahasa Melayu" in request.system
    assert json.loads(judge.user) == {"source": SOURCE, "translation": GOOD_MS}
    assert "all_supported" in judge.system


def test_a_malay_story_gets_an_english_translation(engine: Engine, shelter: uuid.UUID) -> None:
    campaign = add_campaign(engine, shelter, GOOD_MS, "ms")

    run_translation(engine, shelter, campaign, stub_tools(stub_of(SOURCE)), GOOD_MS, "ms")

    assert texts(engine, campaign)["story"] == {"ms": GOOD_MS["story"], "en": SOURCE["story"]}


def assert_only_the_original(
    engine: Engine,
    campaign: uuid.UUID,
    job: Row[Any],
    code: str,
    parts: dict[str, str] = SOURCE,
) -> None:
    record = job.data["translation"]
    assert (job.state, record["error"], record["parts"]) == ("succeeded", code, None)
    assert texts(engine, campaign) == only_original(parts)


@pytest.mark.parametrize("reply", NEW_FACTS.values(), ids=NEW_FACTS.keys())
def test_a_translation_with_a_new_fact_is_rejected(
    engine: Engine, shelter: uuid.UUID, reply: dict[str, str]
) -> None:
    campaign = add_campaign(engine, shelter)

    job = run_translation(engine, shelter, campaign, stub_tools(stub_of(reply)))

    assert_only_the_original(engine, campaign, job, "rejected")


def test_a_negation_must_stay_in_its_claim(engine: Engine, shelter: uuid.UUID) -> None:
    moved = add_campaign(engine, shelter, TWO_CLAIMS)
    right = add_campaign(engine, shelter, TWO_CLAIMS)

    tools = stub_tools(stub_of(MOVED_NEGATION))
    job = run_translation(engine, shelter, moved, tools, TWO_CLAIMS)
    run_translation(engine, shelter, right, stub_tools(stub_of(RIGHT_NEGATION)), TWO_CLAIMS)

    assert_only_the_original(engine, moved, job, "rejected", TWO_CLAIMS)
    assert texts(engine, right)["story"] == {
        "en": TWO_CLAIMS["story"],
        "ms": RIGHT_NEGATION["story"],
    }


# Fixes of the buddy: (the English story, the Malay story of the stub, True when it is saved).
STORIES = {
    "negation of the other procedure": (
        "Milo needs surgery without an injection.",
        "Milo perlu suntikan tanpa pembedahan.",
        False,
    ),
    "the same negation": (
        "Milo needs surgery without an injection.",
        "Milo perlu pembedahan tanpa suntikan.",
        True,
    ),
    "a city for its state": ("Milo is in Selangor.", "Milo berada di klang.", False),
    "the Malay name of the place": ("Milo is in Penang.", "Milo berada di Pulau Pinang.", True),
    "a story in the source language": (SOURCE["story"], SOURCE["story"], False),
    "a number phrase": ("Milo is 2 years old.", "Milo berumur dua belas tahun.", False),
    "an other medicine": ("Milo needs medicine.", "Milo perlu antibiotik.", False),
    "the same medicine": ("Milo needs medicine.", "Milo perlu ubat.", True),
}


@pytest.mark.parametrize(("story", "reply", "saved"), STORIES.values(), ids=STORIES.keys())
def test_each_claim_and_part_is_checked(
    engine: Engine, shelter: uuid.UUID, story: str, reply: str, saved: bool
) -> None:
    source = {**SOURCE, "story": story}
    campaign = add_campaign(engine, shelter, source)

    tools = stub_tools(stub_of({**GOOD_MS, "story": reply}))
    job = run_translation(engine, shelter, campaign, tools, source)

    if saved:
        assert texts(engine, campaign)["story"] == {"en": story, "ms": reply}
    else:
        assert_only_the_original(engine, campaign, job, "rejected", source)


def test_a_reply_that_repeats_the_source_is_rejected(engine: Engine, shelter: uuid.UUID) -> None:
    campaign = add_campaign(engine, shelter)

    job = run_translation(engine, shelter, campaign, stub_tools(stub_of(SOURCE)))

    assert_only_the_original(engine, campaign, job, "rejected")


@pytest.mark.parametrize("reply", WRONG_STRUCTURES.values(), ids=WRONG_STRUCTURES.keys())
def test_a_reply_with_the_wrong_structure_is_rejected(
    engine: Engine, shelter: uuid.UUID, reply: str
) -> None:
    campaign = add_campaign(engine, shelter)

    job = run_translation(engine, shelter, campaign, stub_tools(stub_of(reply)))

    assert_only_the_original(engine, campaign, job, "rejected")


@pytest.mark.parametrize(("error", "code"), FAILURES)
def test_a_model_failure_keeps_only_the_original(
    engine: Engine, shelter: uuid.UUID, error: Exception, code: str
) -> None:
    campaign = add_campaign(engine, shelter)
    stub = Stub(error=error)

    job = run_translation(engine, shelter, campaign, stub_tools(stub))

    assert_only_the_original(engine, campaign, job, code)
    assert len(stub.requests) == 1


def test_no_model_keeps_only_the_original(engine: Engine, shelter: uuid.UUID) -> None:
    campaign = add_campaign(engine, shelter)

    job = run_translation(engine, shelter, campaign, stub_tools(None))

    assert_only_the_original(engine, campaign, job, "unavailable")


# Fix of the buddy (structure C): a new fact in a word that no rule knows. The rules pass it, and
# the meaning check of the model refuses it.
AT_HOME = {**SOURCE, "story": "Milo is at home."}
UNKNOWN_WORDS = {
    "a new name in lower case": "Milo di rumah bersama bella.",
    "a new place in lower case": "Milo tinggal di batu caves.",
}
NOT_SUPPORTED = {
    "false": '{"all_supported": false}',
    "not JSON": "yes",
    "a text for true": '{"all_supported": "true"}',
    "an extra field": '{"all_supported": true, "note": "ok"}',
    "a field two times": '{"all_supported": false, "all_supported": true}',
}


@pytest.mark.parametrize("story", UNKNOWN_WORDS.values(), ids=UNKNOWN_WORDS.keys())
def test_the_meaning_check_refuses_a_new_fact_that_the_rules_pass(
    engine: Engine, shelter: uuid.UUID, story: str
) -> None:
    campaign = add_campaign(engine, shelter, AT_HOME)
    stub = stub_of({**GOOD_MS, "story": story}, '{"all_supported": false}')

    job = run_translation(engine, shelter, campaign, stub_tools(stub), AT_HOME)

    assert len(stub.requests) == 2
    assert_only_the_original(engine, campaign, job, "rejected", AT_HOME)


@pytest.mark.parametrize("verdict", NOT_SUPPORTED.values(), ids=NOT_SUPPORTED.keys())
def test_only_a_confirmed_meaning_check_saves(
    engine: Engine, shelter: uuid.UUID, verdict: str
) -> None:
    campaign = add_campaign(engine, shelter)

    job = run_translation(engine, shelter, campaign, stub_tools(stub_of(GOOD_MS, verdict)))

    assert_only_the_original(engine, campaign, job, "rejected")


def test_a_failure_of_the_meaning_check_keeps_only_the_original(
    engine: Engine, shelter: uuid.UUID
) -> None:
    campaign = add_campaign(engine, shelter)
    stub = stub_of(GOOD_MS)
    stub.error, stub.failing_call = ModelError("failed"), 2

    job = run_translation(engine, shelter, campaign, stub_tools(stub))

    assert_only_the_original(engine, campaign, job, "failed")


def test_the_rules_refuse_before_the_meaning_check(engine: Engine, shelter: uuid.UUID) -> None:
    campaign = add_campaign(engine, shelter)
    stub = stub_of(NEW_FACTS["number"])

    run_translation(engine, shelter, campaign, stub_tools(stub))

    assert len(stub.requests) == 1
