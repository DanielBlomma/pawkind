"""Helpers for the tests of the translation workflow (B-66): a campaign, the stub and one run."""

import json
import uuid
from dataclasses import dataclass, field, replace
from datetime import timedelta
from typing import Any

from sqlalchemy import Engine, Row, text

from tests.drafts import Stub
from tests.jobs import row, run_all, worker
from workflows.drafts.model import ModelReply, ModelRequest
from workflows.drafts.tool import model_tool
from workflows.model import Workflow
from workflows.queue import enqueue
from workflows.tools import TOOLS, Tool
from workflows.translations.workflow import TRANSLATION

FAST = replace(TRANSLATION, retry_delay=timedelta(0))
SOURCE = {
    "title": "Help Milo walk again",
    "story": "Milo is a calm cat of 2 years. He has a broken leg and needs surgery.",
    "need": "RM 1,200 pays for the surgery of Milo.",
}
GOOD_MS = {
    "title": "Bantu Milo berjalan semula",
    "story": "Milo ialah kucing yang tenang berumur 2 tahun. Dia patah kaki dan perlu pembedahan.",
    "need": "RM 1,200 membayar untuk pembedahan Milo.",
}


SUPPORTED = '{"all_supported": true}'


@dataclass
class Replies(Stub):
    """The model stub of the translation: it gives the texts in sequence (the translation, then
    the meaning check), again for each try, and records each request. failing_call: the number of
    the call in each try (1 or 2) that raises error.
    """

    texts: list[str] = field(default_factory=list)
    failing_call: int | None = None

    def complete(self, request: ModelRequest) -> ModelReply:
        self.requests.append(request)
        call = (len(self.requests) - 1) % len(self.texts)
        if self.error is not None and self.failing_call in (None, call + 1):
            raise self.error
        return ModelReply(self.texts[call], self.tokens)


def stub_of(parts: dict[str, Any] | str, verdict: str = SUPPORTED) -> Replies:
    """A stub that translates to the parts as JSON (or the text as it is), and then confirms
    each claim with the verdict.
    """
    text = parts if isinstance(parts, str) else json.dumps(parts, ensure_ascii=False)
    return Replies(texts=[text, verdict])


def stub_tools(stub: Stub | None) -> dict[str, Tool]:
    return {**TOOLS, "translation_model": model_tool(lambda: stub)}


def add_campaign(
    engine: Engine, shelter: uuid.UUID, parts: dict[str, str] = SOURCE, locale: str = "en"
) -> uuid.UUID:
    """A campaign in review with the text of the shelter in one language, as the send leaves it."""
    with engine.begin() as connection:
        animal = connection.scalar(
            text(
                "INSERT INTO animals (id, shelter_id, name, species)"
                " VALUES (gen_random_uuid(), :shelter, 'Milo', 'cat') RETURNING id"
            ),
            {"shelter": shelter},
        )
        campaign = connection.scalar(
            text(
                "INSERT INTO campaigns (id, shelter_id, animal_id, slug, status, name, story,"
                " purpose, locale) VALUES (gen_random_uuid(), :shelter, :animal, :slug,"
                " 'in_review', :name, :story, :purpose, :locale) RETURNING id"
            ),
            {
                "shelter": shelter,
                "animal": animal,
                "slug": f"milo-{uuid.uuid4().hex[:8]}",
                "name": json.dumps({locale: parts["title"]}),
                "story": json.dumps({locale: parts["story"]}),
                "purpose": json.dumps({locale: parts["need"]}),
                "locale": locale,
            },
        )
    assert isinstance(campaign, uuid.UUID)
    return campaign


def run_translation(
    engine: Engine,
    shelter: uuid.UUID,
    campaign: uuid.UUID,
    tools: dict[str, Tool],
    parts: dict[str, str] = SOURCE,
    locale: str = "en",
    workflow: Workflow = FAST,
) -> Row[Any]:
    data = {"campaign_id": str(campaign), "locale": locale, "parts": parts}
    job_id = enqueue(engine, workflow, shelter, f"campaign_translation:{campaign}", data)
    run_all(worker(engine, workflow, tools=tools))
    return row(engine, job_id)


def texts(engine: Engine, campaign: uuid.UUID) -> dict[str, Any]:
    """The name, story and purpose of the campaign, as the public page reads them."""
    with engine.connect() as connection:
        found = connection.execute(
            text("SELECT name, story, purpose FROM campaigns WHERE id = :id"), {"id": campaign}
        ).one()
    return dict(found._mapping)


def only_original(parts: dict[str, str] = SOURCE, locale: str = "en") -> dict[str, Any]:
    return {
        "name": {locale: parts["title"]},
        "story": {locale: parts["story"]},
        "purpose": {locale: parts["need"]},
    }
