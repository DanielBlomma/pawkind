"""B-28 criterion 2 (tester): the model fails, times out or has no key. The job gives the template
draft. The path is the real draft_model tool and Gemini client, against a local HTTP stub."""

import uuid
from collections.abc import Callable
from functools import partial

import pytest
from sqlalchemy import Engine

from tests.b28t import KEY, real_model, reply, row_text
from tests.drafts import FACTS, run_draft, template_parts
from tests.model_server import Answer
from workflows.drafts import prompt
from workflows.drafts.model import ModelRequest
from workflows.tools import TOOLS

NO_USAGE = b'{"candidates": [{"content": {"parts": [{"text": "x"}]}, "finishReason": "STOP"}]}'
WARM = reply('{"template": "warm"}').body
# Each answer of the stub, as a function, so that each test gets a new record of the requests.
FAILURES = {
    "http 500": (lambda: Answer(status=500, body=b"{}"), "failed"),
    "http 429": (lambda: Answer(status=429, body=b'{"error": {"code": "rate"}}'), "failed"),
    "no usage": (lambda: Answer(body=NO_USAGE), "failed"),
    # The client does not follow the redirect (SR-10): the stub sees one request only.
    "redirect": (lambda: Answer(status=307, location="/v1beta/other", body=WARM), "failed"),
    "slow": (lambda: Answer(delay=2, body=WARM), "timeout"),
}


@pytest.mark.parametrize(("make", "code"), FAILURES.values(), ids=FAILURES.keys())
@pytest.mark.parametrize("locale", ["en", "ms"])
def test_a_failed_model_gives_the_template_draft(
    engine: Engine,
    shelter: uuid.UUID,
    monkeypatch: pytest.MonkeyPatch,
    make: Callable[[], Answer],
    code: str,
    locale: str,
) -> None:
    answer = make()
    # The model timeout of the request is 0.5 s here, in place of 20 s.
    monkeypatch.setattr(prompt, "ModelRequest", partial(ModelRequest, timeout=0.5))
    with real_model(monkeypatch, answer):
        job = run_draft(engine, shelter, dict(TOOLS), locale=locale)

    assert len(answer.seen) == 1
    draft = job.data["draft"]
    assert (job.state, job.attempts) == ("succeeded", 1)
    assert (draft["source"], draft["fallback"]) == ("template", code)
    assert draft["parts"] == template_parts(FACTS, locale)
    assert KEY not in row_text(job)


@pytest.mark.parametrize("key", [None, "", "   "])
def test_no_api_key_gives_the_template_draft(
    engine: Engine, shelter: uuid.UUID, monkeypatch: pytest.MonkeyPatch, key: str | None
) -> None:
    answer = reply('{"template": "warm"}')
    with real_model(monkeypatch, answer):
        if key is None:
            monkeypatch.delenv("GEMINI_API_KEY")
        else:
            monkeypatch.setenv("GEMINI_API_KEY", key)
        job = run_draft(engine, shelter, dict(TOOLS))

    assert answer.seen == [], "no request goes to the model without a key"
    draft = job.data["draft"]
    assert (draft["source"], draft["fallback"]) == ("template", "unavailable")
    assert draft["parts"] == template_parts()
