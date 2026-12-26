"""B-148: the AI translation of the about text and the team cards, with a model stub (never the
paid model). A good translation is saved in both directions. A model failure, a translation with
a new fact and a refused meaning check leave only the original, and the job records the failure.
"""

import json
import uuid

import pytest
from sqlalchemy import Engine, text

from tests.drafts import Stub
from tests.shelter_texts import (
    ABOUT_EN,
    ABOUT_MS,
    CARD_EN,
    CARD_MS,
    NAME,
    about_of,
    add_person,
    card_of,
    run,
    save_about,
    save_card,
)
from tests.translations import stub_of, stub_tools
from workflows.drafts.model import ModelError

NEW_FACTS = {
    "a place": ABOUT_MS + " Kami juga bekerja di Penang.",
    "a number": ABOUT_MS.replace("12 kucing", "20 kucing"),
    "a name": ABOUT_MS.replace("Kami menyelamatkan", "Dr Tan menyelamatkan"),
    "a medical fact": ABOUT_MS.replace("merawat 12 kucing", "merawat kanser 12 kucing"),
}


def test_an_english_about_text_gets_a_malay_translation(engine: Engine, shelter: uuid.UUID) -> None:
    job = save_about(engine, shelter, ABOUT_EN, "en")
    stub = stub_of({"about": ABOUT_MS})

    found = run(engine, stub_tools(stub), job)

    record = found.data["translation"]
    assert (found.state, record["error"], record["parts"]) == (
        "succeeded",
        None,
        {"about": ABOUT_MS},
    )
    assert record["prompt_version"] == "shelter-translation-v2"
    assert about_of(engine, shelter) == (ABOUT_EN, "en", ABOUT_MS)
    request, judge = stub.requests
    assert json.loads(request.user) == {"about": ABOUT_EN}
    assert "from English to Bahasa Melayu" in request.system
    assert json.loads(judge.user) == {
        "source": {"about": ABOUT_EN},
        "translation": {"about": ABOUT_MS},
    }


def test_a_malay_card_gets_an_english_translation_without_the_name(
    engine: Engine, shelter: uuid.UUID
) -> None:
    person = add_person(engine, shelter)
    job = save_card(engine, shelter, person, CARD_MS, "ms")
    stub = stub_of(CARD_EN)

    run(engine, stub_tools(stub), job)

    assert card_of(engine, person) == (NAME, CARD_MS["role"], CARD_MS["text"], "ms", CARD_EN)
    request, judge = stub.requests
    assert "from Bahasa Melayu (Malay) to English" in request.system
    assert json.loads(request.user) == CARD_MS
    assert "Rahman" not in request.user + judge.user


def test_a_card_with_only_a_role_gets_a_translation(engine: Engine, shelter: uuid.UUID) -> None:
    person = add_person(engine, shelter)
    job = save_card(engine, shelter, person, {"role": "Founder", "text": ""}, "en")
    stub = stub_of({"role": "Pengasas"})

    run(engine, stub_tools(stub), job)

    assert card_of(engine, person)[4] == {"role": "Pengasas", "text": ""}
    assert json.loads(stub.requests[0].user) == {"role": "Founder"}


@pytest.mark.parametrize("reply", NEW_FACTS.values(), ids=NEW_FACTS.keys())
def test_a_translation_with_a_new_fact_keeps_only_the_original(
    engine: Engine, shelter: uuid.UUID, reply: str
) -> None:
    job = save_about(engine, shelter, ABOUT_EN, "en")

    found = run(engine, stub_tools(stub_of({"about": reply})), job)

    record = found.data["translation"]
    assert (found.state, record["error"], record["parts"]) == ("succeeded", "rejected", None)
    assert about_of(engine, shelter) == (ABOUT_EN, "en", None)


def test_a_card_with_a_new_fact_keeps_only_the_original(engine: Engine, shelter: uuid.UUID) -> None:
    person = add_person(engine, shelter)
    job = save_card(engine, shelter, person, CARD_EN, "en")
    reply = {**CARD_MS, "text": CARD_MS["text"].replace("Aina", "Aina dan Siti")}

    found = run(engine, stub_tools(stub_of(reply)), job)

    assert found.data["translation"]["error"] == "rejected"
    assert card_of(engine, person)[4] is None


@pytest.mark.parametrize(
    ("error", "code"), [(ModelError("failed"), "failed"), (ModelError("timeout"), "timeout")]
)
def test_a_model_failure_keeps_only_the_original(
    engine: Engine, shelter: uuid.UUID, error: Exception, code: str
) -> None:
    job = save_about(engine, shelter, ABOUT_MS, "ms")

    found = run(engine, stub_tools(Stub(error=error)), job)

    record = found.data["translation"]
    assert (record["error"], record["parts"]) == (code, None)
    assert about_of(engine, shelter) == (ABOUT_MS, "ms", None)


def test_a_refused_meaning_check_keeps_only_the_original(
    engine: Engine, shelter: uuid.UUID
) -> None:
    person = add_person(engine, shelter)
    job = save_card(engine, shelter, person, CARD_EN, "en")
    untranslated_role = {**CARD_MS, "role": CARD_EN["role"]}

    found = run(engine, stub_tools(stub_of(untranslated_role, '{"all_supported": false}')), job)

    assert found.data["translation"]["error"] == "rejected"
    assert card_of(engine, person)[4] is None


WRONG = {
    "an extra field": json.dumps({**CARD_MS, "name": "Aina"}),
    "a missing field": json.dumps({"role": CARD_MS["role"]}),
    "a role longer than 80": json.dumps({**CARD_MS, "role": "pengurus " * 10}),
    "the source again": json.dumps(CARD_EN),
    "an english text": json.dumps({**CARD_MS, "text": CARD_EN["text"]}),
    # Fix of the buddy: a fact moves from the text to the role. Each part is checked alone.
    "a moved sentence": json.dumps(
        {
            "role": CARD_MS["role"] + ". Aina merancang penyelamatan",
            "text": "Dan lawatan ke doktor haiwan.",
        }
    ),
    # Fix of the buddy: PostgreSQL text cannot have a NUL character.
    "a NUL in the role": json.dumps({**CARD_MS, "role": "Pengurus\x00"}),
    "a NUL in the text": json.dumps({**CARD_MS, "text": CARD_MS["text"] + "\x00"}),
    # Fix of the buddy: an unpaired surrogate cannot be kept either.
    "a surrogate in the role": json.dumps({**CARD_MS, "role": "Pengurus \ud800"}),
    "a surrogate in the text": json.dumps({**CARD_MS, "text": CARD_MS["text"] + "\ud800"}),
}


@pytest.mark.parametrize("reply", WRONG.values(), ids=WRONG.keys())
def test_a_wrong_reply_keeps_only_the_original(
    engine: Engine, shelter: uuid.UUID, reply: str
) -> None:
    person = add_person(engine, shelter)
    job = save_card(engine, shelter, person, CARD_EN, "en")

    stub = stub_of(reply)
    found = run(engine, stub_tools(stub), job)

    assert (found.state, found.data["translation"]["error"]) == ("succeeded", "rejected")
    assert card_of(engine, person)[4] is None
    assert len(stub.requests) == 1  # No meaning check and no second try.


@pytest.mark.parametrize("bad", ["\x00", "\ud800"], ids=["NUL", "surrogate"])
def test_an_about_reply_that_cannot_be_kept_keeps_only_the_original(
    engine: Engine, shelter: uuid.UUID, bad: str
) -> None:
    job = save_about(engine, shelter, ABOUT_EN, "en")

    found = run(engine, stub_tools(stub_of({"about": ABOUT_MS + bad})), job)

    assert (found.state, found.data["translation"]["error"]) == ("succeeded", "rejected")
    assert about_of(engine, shelter) == (ABOUT_EN, "en", None)


def newer_save(engine: Engine, table: str, column: str, key: uuid.UUID) -> None:
    """A newer save of the same text: its job (not run here) is now the job of the row."""
    with engine.begin() as connection:
        query = f"UPDATE {table} SET {column} = gen_random_uuid() WHERE id = :id"
        connection.execute(text(query), {"id": key})


def test_the_job_of_an_older_about_save_writes_nothing(engine: Engine, shelter: uuid.UUID) -> None:
    older = save_about(engine, shelter, ABOUT_EN, "en")
    newer_save(engine, "shelters", "about_job", shelter)

    found = run(engine, stub_tools(stub_of({"about": ABOUT_MS})), older)

    assert (found.state, found.data["translation"]["parts"]) == ("succeeded", {"about": ABOUT_MS})
    assert about_of(engine, shelter) == (ABOUT_EN, "en", None)


def test_the_job_of_an_older_card_save_writes_nothing(engine: Engine, shelter: uuid.UUID) -> None:
    person = add_person(engine, shelter)
    older = save_card(engine, shelter, person, CARD_EN, "en")
    newer_save(engine, "team_members", "translation_job", person)

    found = run(engine, stub_tools(stub_of(CARD_MS)), older)

    assert (found.state, found.data["translation"]["parts"]) == ("succeeded", CARD_MS)
    assert card_of(engine, person)[4] is None
