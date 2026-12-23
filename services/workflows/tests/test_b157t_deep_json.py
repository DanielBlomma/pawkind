"""B-157 (tester): a model reply with JSON that is too deep for json.loads.

Criterion 1: template_id returns None and raises no error. Criterion 2: the draft workflow
gives the template draft with fallback "rejected" on the first attempt.
"""

import uuid

import pytest
from sqlalchemy import Engine

from tests.drafts import Stub, run_draft, stub_tools, template_parts
from workflows.drafts.validate import template_id

DEEP = {
    "arrays": "[" * 10000 + "]" * 10000,
    "objects": '{"a":' * 10000 + "1" + "}" * 10000,
    "mixed": '[{"a":' * 5000 + "1" + "}]" * 5000,
    "deep template value": '{"template": ' + "[" * 10000 + "]" * 10000 + "}",
    "100000 arrays": "[" * 100000 + "]" * 100000,
    "not closed": "[" * 10000,
}


@pytest.mark.parametrize("text", DEEP.values(), ids=DEEP.keys())
def test_k1_deep_json_gives_none(text: str) -> None:
    assert template_id(text) is None


@pytest.mark.parametrize(
    ("text", "expected"),
    [('{"template": "warm"}', "warm"), (' { "template" : "short" } ', "short")],
)
def test_k1_a_valid_reply_still_gives_the_template(text: str, expected: str) -> None:
    assert template_id(text) == expected


@pytest.mark.parametrize("kind", ["arrays", "objects", "mixed"])
@pytest.mark.parametrize("locale", ["en", "ms"])
def test_k2_deep_json_gives_the_template_draft(
    engine: Engine, shelter: uuid.UUID, kind: str, locale: str
) -> None:
    stub = Stub(text=DEEP[kind])
    job = run_draft(engine, shelter, stub_tools(stub), locale=locale)

    draft = job.data["draft"]
    assert (job.state, job.attempts, job.error) == ("succeeded", 1, None)
    assert len(stub.requests) == 1
    assert (draft["source"], draft["fallback"]) == ("template", "rejected")
    assert draft["parts"] == template_parts(locale=locale)
