"""Criterion 2: when the model fails, times out or is not available, the template draft shows."""

import uuid

import pytest
from sqlalchemy import Engine

from tests.drafts import FACTS, Stub, run_draft, stub_tools, template_parts
from workflows.drafts.model import ModelError
from workflows.tools import TOOLS

FAILURES = [
    (ModelError("failed"), "failed"),
    (ModelError("timeout"), "timeout"),
    (TimeoutError(), "failed"),
    (RuntimeError("the provider broke"), "failed"),
]


@pytest.mark.parametrize(("error", "code"), FAILURES)
@pytest.mark.parametrize("locale", ["en", "ms"])
def test_a_model_failure_gives_the_template_draft(
    engine: Engine, shelter: uuid.UUID, error: Exception, code: str, locale: str
) -> None:
    stub = Stub(error=error)
    job = run_draft(engine, shelter, stub_tools(stub), locale=locale)

    draft = job.data["draft"]
    assert (job.state, job.attempts) == ("succeeded", 1)
    assert len(stub.requests) == 1
    assert draft["parts"] == template_parts(FACTS, locale)
    assert (draft["source"], draft["template"], draft["fallback"]) == ("template", "standard", code)


def test_no_model_gives_the_template_draft(engine: Engine, shelter: uuid.UUID) -> None:
    job = run_draft(engine, shelter, stub_tools(None))

    draft = job.data["draft"]
    assert draft["parts"] == template_parts()
    assert (draft["source"], draft["fallback"]) == ("template", "unavailable")


def test_no_api_key_gives_the_template_draft(
    engine: Engine, shelter: uuid.UUID, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    job = run_draft(engine, shelter, dict(TOOLS))

    draft = job.data["draft"]
    assert draft["parts"] == template_parts()
    assert (draft["fallback"], draft["model"], draft["tokens"]) == ("unavailable", None, 0)
