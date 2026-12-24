"""A model reply with JSON that is too deep for json.loads gives the template draft."""

import uuid

from sqlalchemy import Engine

from tests.drafts import Stub, run_draft, stub_tools, template_parts
from workflows.drafts.validate import template_id

DEEP = "[" * 10000 + "]" * 10000


def test_the_validator_rejects_json_that_is_too_deep() -> None:
    assert template_id(DEEP) is None


def test_json_that_is_too_deep_gives_the_template_draft(engine: Engine, shelter: uuid.UUID) -> None:
    job = run_draft(engine, shelter, stub_tools(Stub(text=DEEP)))

    draft = job.data["draft"]
    assert job.state == "succeeded"
    assert job.attempts == 1
    assert (draft["source"], draft["fallback"]) == ("template", "rejected")
    assert draft["parts"] == template_parts()
