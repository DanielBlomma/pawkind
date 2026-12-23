"""The workflow "share_kit" (B-139). In: {"locale", "facts", "links"}: the language of the
shelter, the approved facts and the campaign link for each language. Out: data["share_kit"] with
6 post texts (Facebook, Instagram and TikTok, each in en and ms) and the record of the model.

The only tool is the model. The workflow posts nothing: the shelter copies each text. Text in the
facts is data only: it goes to the model as JSON and into the templates as values, and no text
selects a tool.
"""

from dataclasses import asdict
from datetime import timedelta
from typing import Any

from app.campaigns.schemas import Locale
from app.shelter_campaigns import share_kit_contract as contract
from app.shelter_campaigns.schemas import ShareFacts
from pydantic import AnyHttpUrl, BaseModel, ConfigDict, Field

from workflows.model import Data, Job, Node, Workflow
from workflows.share_kit import prompt
from workflows.share_kit.links import tagged
from workflows.share_kit.templates import NETWORKS, STANDARD, Network, parts
from workflows.share_kit.validate import template_ids
from workflows.tools import Toolbox


class ShareKitIn(BaseModel):
    model_config = ConfigDict(extra="forbid")

    locale: Locale
    facts: ShareFacts
    # Both languages: the ms text links to the ms page (the web has a locale prefix).
    links: dict[Locale, AnyHttpUrl] = Field(min_length=2)


def outcome(reply: dict[str, Any]) -> tuple[dict[Network, str], str | None]:
    """The template of each network and the fallback code (None when the model selected them)."""
    choices = None if reply["error"] is not None else template_ids(reply["text"])
    if choices is not None:
        return choices, None
    return {network: STANDARD for network in NETWORKS}, reply["error"] or "rejected"


def post(given: ShareKitIn, network: Network, locale: Locale, template: str) -> dict[str, Any]:
    """One post. parts: the text in order, with the care need and the link as their own parts,
    so that the web gives the care need the language of the shelter (B-139)."""
    link = tagged(str(given.links[locale]), network)
    ordered = parts(network, template, locale, given.facts, link)
    text = "".join(part["text"] for part in ordered)
    return {
        "network": network,
        "locale": locale,
        "text": text,
        "parts": ordered,
        "link": link,
        "template": template,
    }


def share_kit(job: Job, tools: Toolbox) -> Data:
    given = ShareKitIn.model_validate(job.data)
    reply = tools.call("draft_model", asdict(prompt.request(given.locale, given.facts)))
    choices, fallback = outcome(reply)
    source = {"source": "template" if fallback else "model", "fallback": fallback}
    other: Locale = "ms" if given.locale == "en" else "en"
    texts = [
        post(given, network, locale, choices[network]) | source
        for locale in (given.locale, other)
        for network in NETWORKS
    ]
    record = {
        "texts": texts,
        "prompt_version": prompt.PROMPT_VERSION,
        "model": reply["model"],
        "tokens": reply["tokens"],
    }
    return {**job.data, "share_kit": record}


# The API adds the job (app/shelter_campaigns/share_kit_job.py), so both use one contract.
SHARE_KIT = Workflow(
    kind=contract.KIND,
    nodes=(Node(contract.NODE, share_kit, None),),
    max_attempts=contract.MAX_ATTEMPTS,
    deadline=contract.DEADLINE,
    retry_delay=timedelta(seconds=5),
    tools=frozenset({"draft_model"}),
)
