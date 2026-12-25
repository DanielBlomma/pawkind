"""Helpers for the tests of the shelter text translation (B-148): a save as the API does it, the
texts in en and ms, and one run of the worker with the model stub of tests/translations.py.
"""

import uuid
from dataclasses import replace
from datetime import timedelta
from typing import Any

from sqlalchemy import Engine, Row, text

from tests.jobs import row, run_all, worker
from workflows.queue import enqueue
from workflows.shelter_texts.workflow import SHELTER_TEXT_TRANSLATION
from workflows.tools import Tool

FAST = replace(SHELTER_TEXT_TRANSLATION, retry_delay=timedelta(0))
ABOUT_EN = (
    "Paws Haven KL is a small shelter in Kuala Lumpur. We rescue stray cats and dogs, and our vet"
    " treats 12 cats each month."
)
ABOUT_MS = (
    "Paws Haven KL ialah pusat perlindungan kecil di Kuala Lumpur. Kami menyelamatkan kucing dan"
    " anjing jalanan, dan doktor haiwan kami merawat 12 kucing setiap bulan."
)
CARD_EN = {"role": "Shelter manager", "text": "Aina plans the rescues and the vet visits."}
CARD_MS = {
    "role": "Pengurus pusat perlindungan",
    "text": "Aina merancang penyelamatan dan lawatan ke doktor haiwan.",
}
NAME = "Aina Rahman"


def new_job(engine: Engine, shelter: uuid.UUID, person: uuid.UUID | None, **data: Any) -> uuid.UUID:
    data = {"person_id": None if person is None else str(person), **data}
    return enqueue(engine, FAST, shelter, f"shelter_text_translation:{uuid.uuid4()}", data)


def save_about(engine: Engine, shelter: uuid.UUID, about: str, locale: str) -> uuid.UUID:
    """The about text, its language and the id of its new job, as PUT /about keeps them."""
    job = new_job(engine, shelter, None, locale=locale, parts={"about": about})
    with engine.begin() as connection:
        connection.execute(
            text(
                "UPDATE shelters SET about = :about, about_locale = :locale,"
                " about_translation = NULL, about_job = :job WHERE id = :shelter"
            ),
            {"about": about, "locale": locale, "job": job, "shelter": shelter},
        )
    return job


def add_person(engine: Engine, shelter: uuid.UUID) -> uuid.UUID:
    with engine.begin() as connection:
        person = connection.scalar(
            text(
                "INSERT INTO team_members (id, shelter_id, name, role, text, consent)"
                " VALUES (gen_random_uuid(), :shelter, :name, '', '', true) RETURNING id"
            ),
            {"shelter": shelter, "name": NAME},
        )
    assert isinstance(person, uuid.UUID)
    return person


def save_card(
    engine: Engine, shelter: uuid.UUID, person: uuid.UUID, card: dict[str, str], locale: str
) -> uuid.UUID:
    """The role, the text, their language and the id of the new job, as the API keeps them."""
    parts = card if card["text"] else {"role": card["role"]}
    job = new_job(engine, shelter, person, locale=locale, parts=parts)
    with engine.begin() as connection:
        connection.execute(
            text(
                "UPDATE team_members SET role = :role, text = :text, locale = :locale,"
                " translation = NULL, translation_job = :job WHERE id = :person"
            ),
            {**card, "locale": locale, "job": job, "person": person},
        )
    return job


def run(engine: Engine, tools: dict[str, Tool], job: uuid.UUID) -> Row[Any]:
    run_all(worker(engine, FAST, tools=tools))
    return row(engine, job)


def about_of(engine: Engine, shelter: uuid.UUID) -> tuple[Any, ...]:
    with engine.connect() as connection:
        query = "SELECT about, about_locale, about_translation FROM shelters WHERE id = :id"
        return tuple(connection.execute(text(query), {"id": shelter}).one())


def card_of(engine: Engine, person: uuid.UUID) -> tuple[Any, ...]:
    with engine.connect() as connection:
        query = "SELECT name, role, text, locale, translation FROM team_members WHERE id = :id"
        return tuple(connection.execute(text(query), {"id": person}).one())
