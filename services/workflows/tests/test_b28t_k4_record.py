"""B-28 criterion 4 (tester): each draft record has the prompt version, the model and the token
count, for each outcome. The real Gemini client records the model of DRAFT_MODEL and the tokens
of the reply. The key is never in the job row."""

import uuid
from typing import Any

import pytest
from sqlalchemy import Engine

from tests.b28t import KEY, real_model, reply, row_text
from tests.drafts import Stub, run_draft, stub_tools
from workflows.drafts.model import ModelError
from workflows.tools import TOOLS

STUBS: dict[str, tuple[Stub | None, str | None, int]] = {
    "model draft": (Stub(text='{"template": "short"}', tokens=64), "stub-model", 64),
    "rejected": (Stub(text="Milo is blind.", tokens=33), "stub-model", 33),
    "failed": (Stub(error=ModelError("failed")), "stub-model", 0),
    "timeout": (Stub(error=ModelError("timeout")), "stub-model", 0),
    "no model": (None, None, 0),
}


def record(job: Any) -> tuple[Any, ...]:
    draft = job.data["draft"]
    return draft["prompt_version"], draft["model"], draft["tokens"]


@pytest.mark.parametrize(("stub", "model", "tokens"), STUBS.values(), ids=STUBS.keys())
def test_each_draft_records_the_prompt_the_model_and_the_tokens(
    engine: Engine, shelter: uuid.UUID, stub: Stub | None, model: str | None, tokens: int
) -> None:
    job = run_draft(engine, shelter, stub_tools(stub))

    assert record(job) == ("draft-v1", model, tokens)


@pytest.mark.parametrize(
    ("content", "source"), [('{"template": "warm"}', "model"), ("Milo is blind.", "template")]
)
def test_the_real_client_records_its_model_and_the_tokens_of_the_reply(
    engine: Engine, shelter: uuid.UUID, monkeypatch: pytest.MonkeyPatch, content: str, source: str
) -> None:
    monkeypatch.setenv("DRAFT_MODEL", "b28t-model")
    with real_model(monkeypatch, reply(content, tokens=123)) as answer:
        job = run_draft(engine, shelter, dict(TOOLS))

    assert answer.seen[0]["path"] == "/v1beta/models/b28t-model:generateContent"
    assert job.data["draft"]["source"] == source
    assert record(job) == ("draft-v1", "b28t-model", 123)
    assert KEY not in row_text(job)
