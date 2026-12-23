"""Helpers for the tests of the Share kit workflow: the input, one run and the standard texts."""

import uuid
from dataclasses import replace
from datetime import timedelta
from typing import Any

from sqlalchemy import Engine, Row

from tests.drafts import FACTS as DRAFT_FACTS
from tests.jobs import row, run_all, worker
from workflows.queue import enqueue
from workflows.share_kit.workflow import SHARE_KIT
from workflows.tools import Tool

FAST_SHARE_KIT = replace(SHARE_KIT, retry_delay=timedelta(0))
LINKS = {
    "en": "https://pawkind.example/en/campaigns/c-1",
    "ms": "https://pawkind.example/ms/campaigns/c-1",
}
# Only the facts of the templates (ShareFacts): the job never has the age or the evidence.
FACTS = {name: DRAFT_FACTS[name] for name in ("animal_name", "species", "care_need", "target")}
VALID = '{"facebook": "warm", "instagram": "short", "tiktok": "standard"}'


def run_share_kit(
    engine: Engine,
    shelter: uuid.UUID,
    tools: dict[str, Tool],
    facts: dict[str, Any] = FACTS,
    locale: str = "en",
    links: dict[str, str] = LINKS,
) -> Row[Any]:
    data = {"locale": locale, "facts": facts, "links": links}
    job_id = enqueue(engine, FAST_SHARE_KIT, shelter, "share-1", data)
    assert run_all(worker(engine, FAST_SHARE_KIT, timedelta(minutes=1), tools)) == 1
    return row(engine, job_id)


def standard_en(network: str) -> str:
    """The standard en text for Milo, written out, with the tagged link."""
    link = f"{LINKS['en']}?src={network}"
    texts = {
        "facebook": "Help Milo, a cat.\nThe money pays for: Surgery for a broken leg\n"
        f"Our target is RM 1,200.\nDonate here: {link}",
        "instagram": "Help Milo, a cat.\nFor: Surgery for a broken leg\nTarget: RM 1,200\n"
        f"Donate: {link}\n#PawKind",
        "tiktok": f"Help Milo: Surgery for a broken leg\nTarget: RM 1,200\n{link}\n#PawKind",
    }
    return texts[network]
