"""The workflow "shelter_text_translation" (B-148). In: {"person_id", "locale", "parts"} (see
app/shelter_pages/translation_contract.py). Out: data["translation"] with the checked parts (or
null), the error code, the prompt version, the model and the tokens. The save of the node writes
the checked parts to the about text or to the team card, in the transaction of the end of the job.

The same steps as the campaign translation (B-66): one model call translates, the rule check
(check.py) runs, and a second call checks the meaning. Text in the parts is data only.
"""

from dataclasses import asdict
from datetime import timedelta
from typing import Any

from app.campaigns.schemas import Locale
from app.db.models import Shelter, TeamMember
from app.shelter_pages import translation_contract as contract
from sqlalchemy import Connection, update

from workflows.model import Data, Job, Node, Workflow
from workflows.shelter_texts import prompt
from workflows.shelter_texts.check import checked, fact_texts
from workflows.tools import Toolbox
from workflows.translations.first_words import first_words
from workflows.translations.workflow import judged

SHELTERS = Shelter.metadata.tables["shelters"]
TEAM = TeamMember.metadata.tables["team_members"]


def outcome(
    source: dict[str, str], reply: dict[str, Any], target: Locale
) -> tuple[dict[str, str] | None, str | None]:
    """The parts that the rules accept, or None and the error code."""
    if reply["error"] is not None:
        return None, reply["error"]
    parts = checked(source, reply["text"], target)
    return (parts, None) if parts is not None else (None, "rejected")


def translate(job: Job, tools: Toolbox) -> Data:
    """The translation, then the rule check, then the meaning check by a second model call."""
    locale = job.data["locale"]
    source: dict[str, str] = job.data["parts"]
    target = contract.OTHER[locale]
    reply = tools.call("translation_model", asdict(prompt.request(locale, target, source)))
    parts, error = outcome(source, reply, target)
    tokens = reply["tokens"]
    if parts is not None:
        words = first_words(fact_texts(source, parts))
        judge = prompt.judge_request(locale, target, source, parts, words)
        verdict = tools.call("translation_model", asdict(judge))
        tokens += verdict["tokens"]
        error = judged(verdict, words)
    record = {
        "parts": None if error is not None else parts,
        "error": error,
        "prompt_version": prompt.PROMPT_VERSION,
        "model": reply["model"],
        "tokens": tokens,
    }
    return {**job.data, "translation": record}


def save(connection: Connection, job: Job) -> None:
    """Write the checked parts, only while the row still has the job of this save. When a newer
    save changed the text, or the card is gone, nothing changes. Nothing when the check refused
    or the model failed: then the text keeps no translation.
    """
    parts = job.data["translation"]["parts"]
    if parts is None:
        return
    person = job.data["person_id"]
    if person is None:
        about = update(SHELTERS).where(
            SHELTERS.c.id == job.shelter_id, SHELTERS.c.about_job == job.id
        )
        connection.execute(about.values(about_translation=parts["about"]))
        return
    card = update(TEAM).where(
        TEAM.c.id == person, TEAM.c.shelter_id == job.shelter_id, TEAM.c.translation_job == job.id
    )
    texts = {"role": parts["role"], "text": parts.get("text", "")}
    connection.execute(card.values(translation=texts))


# The API adds the job (app/shelter_pages/translations.py), so both use one contract.
SHELTER_TEXT_TRANSLATION = Workflow(
    kind=contract.KIND,
    nodes=(Node(contract.NODE, translate, None, save),),
    max_attempts=contract.MAX_ATTEMPTS,
    deadline=contract.DEADLINE,
    retry_delay=timedelta(seconds=5),
    tools=frozenset({"translation_model"}),
)
