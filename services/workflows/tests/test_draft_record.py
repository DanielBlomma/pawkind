"""Criterion 4: each draft records the prompt version, the model and the token count."""

import uuid

from sqlalchemy import Engine

from tests.drafts import Stub, run_draft, stub_tools
from workflows.drafts.prompt import PROMPT_VERSION


def test_a_model_draft_records_the_prompt_version_the_model_and_the_tokens(
    engine: Engine, shelter: uuid.UUID
) -> None:
    job = run_draft(engine, shelter, stub_tools(Stub(tokens=57)))

    draft = job.data["draft"]
    assert (draft["prompt_version"], draft["model"], draft["tokens"]) == (
        PROMPT_VERSION,
        "stub-model",
        57,
    )
    assert (draft["source"], draft["template"], draft["fallback"]) == ("model", "warm", None)
    assert draft["parts"] == {
        "title": "Milo needs your help: Surgery for a broken leg",
        "story": "Meet Milo, a cat. Age: 2 years.",
        "need": "With RM 1,200, we can pay for: Surgery for a broken leg",
    }


def test_a_rejected_draft_records_the_tokens_of_the_model(
    engine: Engine, shelter: uuid.UUID
) -> None:
    job = run_draft(engine, shelter, stub_tools(Stub(text="Milo is blind.", tokens=31)))

    draft = job.data["draft"]
    assert (draft["prompt_version"], draft["model"], draft["tokens"]) == (
        PROMPT_VERSION,
        "stub-model",
        31,
    )
    assert draft["fallback"] == "rejected"
