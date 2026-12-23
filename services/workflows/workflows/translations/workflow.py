"""The workflow "campaign_translation". In: {"campaign_id", "locale", "parts"} (the sent text).
Out: data["translation"] with the checked parts (or null), the error code, the prompt version, the
model and the tokens. The save of the node writes the checked parts to the campaign in the
transaction of the end of the job.

The only tool is the model. Text in the parts is data only: it goes to the model as JSON, and no
text selects a tool. The workflow cannot publish or approve: the moderator approves (B-66).
"""

from dataclasses import asdict
from datetime import timedelta
from typing import Any

from app.campaigns.schemas import Locale
from app.db.models import Campaign
from app.shelter_campaigns import translation_contract as contract
from app.shelter_campaigns.schemas import Parts
from sqlalchemy import Connection, func, type_coerce, update
from sqlalchemy.dialects.postgresql import JSONB

from workflows.model import Data, Job, Node, Workflow
from workflows.tools import Toolbox
from workflows.translations import prompt
from workflows.translations.check import checked

CAMPAIGNS = Campaign.metadata.tables["campaigns"]
# The part of the editor and its column on the campaign.
COLUMNS = {"title": "name", "story": "story", "need": "purpose"}


class NotSaved(Exception):
    """The campaign of the job is not there, is not in review, or has an other language."""


def outcome(
    source: Parts, reply: dict[str, Any], target: Locale
) -> tuple[Parts | None, str | None]:
    """The checked parts, or None and the error code."""
    if reply["error"] is not None:
        return None, reply["error"]
    parts = checked(source, reply["text"], target)
    return (parts, None) if parts is not None else (None, "rejected")


def translate(job: Job, tools: Toolbox) -> Data:
    locale = job.data["locale"]
    source = Parts.model_validate(job.data["parts"])
    target = contract.OTHER[locale]
    reply = tools.call("translation_model", asdict(prompt.request(locale, target, source)))
    parts, error = outcome(source, reply, target)
    record = {
        "parts": None if parts is None else parts.model_dump(),
        "error": error,
        "prompt_version": prompt.PROMPT_VERSION,
        "model": reply["model"],
        "tokens": reply["tokens"],
    }
    return {**job.data, "translation": record}


def save(connection: Connection, job: Job) -> None:
    """Add the checked parts in the other language to the campaign. Nothing when the check
    refused or the model failed: then the campaign keeps only the original text.
    """
    parts = job.data["translation"]["parts"]
    if parts is None:
        return
    locale = job.data["locale"]
    other = contract.OTHER[locale]
    values = {
        column: func.coalesce(CAMPAIGNS.c[column], type_coerce({}, JSONB)).op("||")(
            type_coerce({other: parts[part]}, JSONB)
        )
        for part, column in COLUMNS.items()
    }
    query = (
        update(CAMPAIGNS)
        .where(
            CAMPAIGNS.c.id == job.data["campaign_id"],
            CAMPAIGNS.c.shelter_id == job.shelter_id,
            CAMPAIGNS.c.locale == locale,
            # Only a campaign that waits for the moderator gets the translation.
            CAMPAIGNS.c.status == "in_review",
        )
        .values(values)
    )
    if connection.execute(query).rowcount != 1:
        raise NotSaved


# The API adds the job (app/shelter_campaigns/translations.py), so both use one contract.
TRANSLATION = Workflow(
    kind=contract.KIND,
    nodes=(Node(contract.NODE, translate, None, save),),
    max_attempts=contract.MAX_ATTEMPTS,
    deadline=contract.DEADLINE,
    retry_delay=timedelta(seconds=5),
    tools=frozenset({"translation_model"}),
)
