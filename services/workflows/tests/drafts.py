"""Helpers for the tests of the draft workflow: a model stub, the facts and one run."""

import uuid
from dataclasses import dataclass, field, replace
from datetime import timedelta
from typing import Any

from app.shelter_campaigns.schemas import Facts, Parts
from sqlalchemy import Engine, Row

from tests.jobs import row, run_all, worker
from workflows.drafts.model import ModelReply, ModelRequest
from workflows.drafts.tool import model_tool
from workflows.drafts.workflow import DRAFT
from workflows.queue import enqueue
from workflows.tools import TOOLS, Tool

FAST_DRAFT = replace(DRAFT, retry_delay=timedelta(0))
FACTS: dict[str, Any] = {
    "animal_name": "Milo",
    "species": "cat",
    "age": "2 years",
    "care_need": "Surgery for a broken leg",
    "target": 1200,
    "evidence": {"name": "milo-xray.jpg", "type": "image/jpeg"},
}


@dataclass
class Stub:
    """The model stub. It records each request, and gives the text or raises the error."""

    text: str = '{"template": "warm"}'
    tokens: int = 42
    error: Exception | None = None
    name: str = "stub-model"
    requests: list[ModelRequest] = field(default_factory=list)

    def complete(self, request: ModelRequest) -> ModelReply:
        self.requests.append(request)
        if self.error is not None:
            raise self.error
        return ModelReply(self.text, self.tokens)


def stub_tools(stub: Stub | None, **more: Tool) -> dict[str, Tool]:
    return {**TOOLS, "draft_model": model_tool(lambda: stub), **more}


def run_draft(
    engine: Engine,
    shelter: uuid.UUID,
    tools: dict[str, Tool],
    facts: dict[str, Any] = FACTS,
    locale: str = "en",
    lease: timedelta = timedelta(minutes=1),
) -> Row[Any]:
    job_id = enqueue(engine, FAST_DRAFT, shelter, "draft-1", {"locale": locale, "facts": facts})
    assert run_all(worker(engine, FAST_DRAFT, lease, tools)) == 1
    return row(engine, job_id)


def template_parts(facts: dict[str, Any] = FACTS, locale: str = "en") -> dict[str, str]:
    """The text of the template of the prototype, written out, the same as the web app."""
    parsed = Facts.model_validate(facts)
    money = f"RM {int(parsed.target):,}"
    if locale == "ms":
        return Parts(
            title=f"Bantu {parsed.animal_name}: {parsed.care_need}",
            story=f"{parsed.animal_name} ialah seekor kucing. Umur: {parsed.age}.",
            need=f"Sasaran dana ialah {money}. Wang ini membayar untuk: {parsed.care_need}",
        ).model_dump()
    return Parts(
        title=f"Help {parsed.animal_name}: {parsed.care_need}",
        story=f"{parsed.animal_name} is a cat. Age: {parsed.age}.",
        need=f"The funding target is {money}. The money pays for: {parsed.care_need}",
    ).model_dump()
