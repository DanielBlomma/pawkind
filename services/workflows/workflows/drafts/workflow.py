"""The workflow "campaign_draft". In: {"locale", "facts"} (the approved facts of the shelter).
Out: data["draft"] with the parts and the record of the prompt version, the model and the tokens.

The only tool is the model. The workflow cannot publish or approve: the shelter approves the
draft (B-22). Text in the facts is data only: it goes to the model as JSON and into the
template as values, and no text selects a tool.
"""

from dataclasses import asdict
from datetime import timedelta
from typing import Any

from app.shelter_campaigns import draft_contract as contract
from app.shelter_campaigns.schemas import StoredFacts

from workflows.drafts import prompt
from workflows.drafts.templates import STANDARD, render
from workflows.drafts.validate import template_id
from workflows.model import Data, Job, Node, Workflow
from workflows.tools import Toolbox


def outcome(reply: dict[str, Any]) -> tuple[str, str | None]:
    """The template to fill and the fallback code (None when the model selected it)."""
    if reply["error"] is not None:
        return STANDARD, reply["error"]
    choice = template_id(reply["text"])
    return (STANDARD, "rejected") if choice is None else (choice, None)


def draft(job: Job, tools: Toolbox) -> Data:
    locale = job.data["locale"]
    facts = StoredFacts.model_validate(job.data["facts"])
    reply = tools.call("draft_model", asdict(prompt.request(locale, facts)))
    template, fallback = outcome(reply)
    record = {
        "parts": render(template, locale, facts).model_dump(),
        "template": template,
        "source": "template" if fallback else "model",
        "fallback": fallback,
        "prompt_version": prompt.PROMPT_VERSION,
        "model": reply["model"],
        "tokens": reply["tokens"],
    }
    return {**job.data, "draft": record}


# The API adds the job (app/shelter_campaigns/drafts.py), so both use one contract.
DRAFT = Workflow(
    kind=contract.KIND,
    nodes=(Node(contract.NODE, draft, None),),
    max_attempts=contract.MAX_ATTEMPTS,
    deadline=contract.DEADLINE,
    retry_delay=timedelta(seconds=5),
    tools=frozenset({"draft_model"}),
)
