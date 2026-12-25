"""B-148: the API keeps the language of the about text and of each team card, starts one
translation job at each change of the texts, and gives the text, its language and a good
translation on the page. The worker tests (services/workflows) prove the translation itself.
"""

from typing import Any

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select, update
from sqlalchemy.orm import Session

from app.db.models import Shelter, TeamMember, WorkflowRun
from app.seed import seed
from app.shelter_pages.translation_contract import KIND
from tests.api.login import client_of
from tests.api.pages import PERSON, SHELTER, added, page

ABOUT = "Kami memberi makan kucing jalanan."
PUBLIC = f"/shelter-pages/{SHELTER}"


def without_about(client: TestClient, engine: Engine) -> TestClient:
    """A member of the seed shelter after it removes the English seed text: the next text gets
    the page language.
    """
    member = client_of(client, engine, SHELTER)
    assert member.put(page(end="/about"), json={"about": "", "locale": "en"}).status_code == 200
    return member


def jobs(engine: Engine) -> list[WorkflowRun]:
    with Session(engine) as session:
        query = select(WorkflowRun).where(WorkflowRun.kind == KIND)
        return list(session.scalars(query.order_by(WorkflowRun.created_at)))


def shelter_row(engine: Engine) -> Shelter:
    with Session(engine) as session:
        return session.scalars(select(Shelter).where(Shelter.slug == SHELTER)).one()


def translated(engine: Engine, model: Any, values: dict[str, Any]) -> None:
    """The translation as the worker writes it (services/workflows)."""
    with Session(engine) as session, session.begin():
        session.execute(update(model).values(values))


def test_the_seed_page_gives_english_texts_without_a_translation(client: TestClient) -> None:
    found = client.get(PUBLIC).json()

    assert (found["about_locale"], found["about_translation"]) == ("en", None)
    assert {(p["locale"], p["translation"]) for p in found["team"]} == {("en", None)}


def test_a_new_seed_removes_the_translations_of_earlier_edits(
    client: TestClient, engine: Engine
) -> None:
    member = without_about(client, engine)
    member.put(page(end="/about"), json={"about": ABOUT, "locale": "ms"})
    translated(engine, Shelter, {"about_translation": "We feed street cats."})
    translated(engine, TeamMember, {"translation": {"role": "Sukarelawan", "text": "Dia."}})

    with Session(engine) as session, session.begin():
        seed(session)

    found = client.get(PUBLIC).json()
    assert (found["about_locale"], found["about_translation"]) == ("en", None)
    assert {(p["locale"], p["translation"]) for p in found["team"]} == {("en", None)}
    assert shelter_row(engine).about_job is None


def test_an_edit_of_the_seed_text_keeps_english(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)

    member.put(page(end="/about"), json={"about": "We help strays.", "locale": "ms"})

    assert client.get(PUBLIC).json()["about_locale"] == "en"
    assert jobs(engine)[0].data["locale"] == "en"


def test_a_changed_about_text_keeps_its_language_and_starts_one_job(
    client: TestClient, engine: Engine
) -> None:
    member = without_about(client, engine)

    assert member.put(page(end="/about"), json={"about": ABOUT, "locale": "ms"}).status_code == 200

    [job] = jobs(engine)
    assert job.data == {"person_id": None, "locale": "ms", "parts": {"about": ABOUT}}
    assert (job.state, job.node) == ("queued", "translate")
    assert shelter_row(engine).about_job == job.id
    found = client.get(PUBLIC).json()
    assert (found["about"], found["about_locale"], found["about_translation"]) == (
        ABOUT,
        "ms",
        None,
    )


def test_the_page_gives_a_good_translation_until_the_next_change(
    client: TestClient, engine: Engine
) -> None:
    member = without_about(client, engine)
    member.put(page(end="/about"), json={"about": ABOUT, "locale": "ms"})
    translated(engine, Shelter, {"about_translation": "We feed street cats."})

    assert client.get(PUBLIC).json()["about_translation"] == "We feed street cats."
    # The same text from the other page language: no new job, the language and translation stay.
    member.put(page(end="/about"), json={"about": ABOUT, "locale": "en"})
    found = client.get(PUBLIC).json()
    assert (len(jobs(engine)), found["about_locale"]) == (1, "ms")
    assert found["about_translation"] == "We feed street cats."
    # An edit keeps the saved language, the same as a campaign edit (B-66).
    edit = {"about": "Kami beri makan kucing.", "locale": "en"}
    saved = member.put(page(end="/about"), json=edit).json()
    assert saved == {"about": "Kami beri makan kucing.", "about_locale": "ms"}
    found = client.get(PUBLIC).json()
    assert (found["about_locale"], found["about_translation"]) == ("ms", None)
    newest = jobs(engine)[1]
    assert (shelter_row(engine).about_job, newest.data["locale"]) == (newest.id, "ms")


def test_a_new_about_text_after_an_empty_one_gets_the_page_language(
    client: TestClient, engine: Engine
) -> None:
    member = without_about(client, engine)

    member.put(page(end="/about"), json={"about": ABOUT, "locale": "ms"})

    assert client.get(PUBLIC).json()["about_locale"] == "ms"
    assert jobs(engine)[-1].data["locale"] == "ms"


def test_an_empty_about_text_has_no_language_and_no_job(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)

    member.put(page(end="/about"), json={"about": "", "locale": "ms"})

    found = client.get(PUBLIC).json()
    assert (found["about"], found["about_locale"], found["about_translation"]) == (None, None, None)
    assert (jobs(engine), shelter_row(engine).about_job) == ([], None)


def test_a_new_card_starts_a_job_without_the_name(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)

    person = added(member, locale="ms", role="Sukarelawan", text="Dia memberi makan kucing.")
    added(member, text="")

    first, second = jobs(engine)
    assert first.data == {
        "person_id": person,
        "locale": "ms",
        "parts": {"role": "Sukarelawan", "text": "Dia memberi makan kucing."},
    }
    assert second.data["parts"] == {"role": PERSON["role"]}
    card = client.get(PUBLIC).json()["team"][-2]
    assert (card["locale"], card["translation"]) == ("ms", None)


def test_only_a_change_of_the_role_or_the_text_starts_a_new_job(
    client: TestClient, engine: Engine
) -> None:
    member = client_of(client, engine, SHELTER)
    person = added(member)
    texts = {"role": "Sukarelawan", "text": "Dia memberi makan kucing."}
    translated(engine, TeamMember, {"translation": texts})
    path = page(end=f"/team/{person}")

    # A new name and consent from the other page language: the texts and their language stay.
    kept = member.put(path, json={**PERSON, "name": "Nur", "consent": False, "locale": "ms"})
    assert (kept.json()["locale"], kept.json()["translation"], len(jobs(engine))) == (
        "en",
        texts,
        1,
    )
    # A changed text keeps the language of the card, the same as a campaign edit (B-66).
    changed = member.put(path, json={**PERSON, "text": "She feeds the kittens.", "locale": "ms"})
    assert (changed.json()["locale"], changed.json()["translation"]) == ("en", None)
    newest = jobs(engine)[-1]
    assert newest.data["locale"] == "en"
    assert newest.data["parts"] == {"role": PERSON["role"], "text": "She feeds the kittens."}
    with Session(engine) as session:
        card = session.get(TeamMember, newest.data["person_id"])
        assert card is not None and card.translation_job == newest.id


def test_a_body_without_the_page_language_gives_422(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)
    person = added(member)
    no_locale = {k: v for k, v in PERSON.items() if k != "locale"}

    assert member.put(page(end="/about"), json={"about": ABOUT}).status_code == 422
    assert member.post(page(end="/team"), json=no_locale).status_code == 422
    assert member.put(page(end=f"/team/{person}"), json=no_locale).status_code == 422
    assert member.put(page(end="/about"), json={"about": ABOUT, "locale": "sv"}).status_code == 422
