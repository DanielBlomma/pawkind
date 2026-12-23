"""B-28 criterion 1 (tester): a model stub that gives an invented fact. The validator rejects the
reply, and the job keeps the template draft. The path is the real one: the draft_model tool of
TOOLS, the Gemini client and its HTTP request, against a local stub of the Gemini API."""

import json
import uuid

import pytest
from sqlalchemy import Engine

from tests.b28t import real_model, reply
from tests.drafts import FACTS, run_draft, template_parts
from workflows.tools import TOOLS

INVENTED_WORDS = ["vaccinated", "blind", "car", "3 years", "RM 900", "Max"]
REPLIES = {
    "free text": "Milo is vaccinated, 3 years old and blind.",
    "full draft": json.dumps(
        {"title": "Help Max", "story": "Milo is vaccinated.", "need": "RM 900 for food"}
    ),
    "extra field": json.dumps({"template": "warm", "story": "Milo was hit by a car."}),
    "fact as id": json.dumps({"template": "Milo is blind"}),
    "id in a list": json.dumps(["warm", "Milo is vaccinated"]),
    "two fields": json.dumps({"template": "short", "age": "3 years"}),
}


@pytest.mark.parametrize("content", REPLIES.values(), ids=REPLIES.keys())
@pytest.mark.parametrize("locale", ["en", "ms"])
def test_the_validator_rejects_an_invented_fact_from_the_model_stub(
    engine: Engine,
    shelter: uuid.UUID,
    monkeypatch: pytest.MonkeyPatch,
    content: str,
    locale: str,
) -> None:
    with real_model(monkeypatch, reply(content)) as answer:
        job = run_draft(engine, shelter, dict(TOOLS), locale=locale)

    assert len(answer.seen) == 1, "the stub of the model got the request"
    draft = job.data["draft"]
    assert job.state == "succeeded"
    assert (draft["source"], draft["template"], draft["fallback"]) == (
        "template",
        "standard",
        "rejected",
    )
    assert draft["parts"] == template_parts(FACTS, locale)
    text = json.dumps(draft["parts"])
    assert [word for word in INVENTED_WORDS if word in text] == []
