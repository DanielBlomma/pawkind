"""B-89 criterion 3 (tester): without the key, with a wrong key, or when Gemini does not answer
or sends a redirect, the shelter gets the template draft in less than 10 seconds.

The real path: the draft_model tool of TOOLS, the Gemini client and its HTTP request, against a
local stub of the Gemini API, with the real TIMEOUT_SECONDS (no patch). The test measures the job.
The shelter also waits for the worker poll (1 s) and for the poll of the web (2 s between two
requests, and the API answers 0.25 s after the end of the job). Thus the job must end in
10 - 1 - 2.25 = 6.75 seconds.
"""

import json
import time
import uuid
from collections.abc import Callable

import pytest
from sqlalchemy import Engine

from tests.b28t import KEY, real_model, reply, row_text
from tests.drafts import FACTS, run_draft, template_parts
from tests.model_server import Answer
from workflows.tools import TOOLS

JOB_SECONDS = 6.75
# The answer of Google to a key that is not valid (B-89: the factory key gave this answer).
INVALID = {
    "error": {
        "code": 400,
        "message": "API key not valid. Please pass a valid API key.",
        "status": "INVALID_ARGUMENT",
        "details": [{"reason": "API_KEY_INVALID", "domain": "googleapis.com"}],
    }
}
WARM = reply('{"template": "warm"}').body
CASES: dict[str, tuple[Callable[[], Answer], str]] = {
    "B wrong key": (lambda: Answer(status=400, body=json.dumps(INVALID).encode()), "failed"),
    # Longer than the model timeout: the stub never answers in time.
    "C no answer": (lambda: Answer(delay=25, body=WARM), "timeout"),
    "C redirect 302": (lambda: Answer(status=302, location="/v1beta/other", body=WARM), "failed"),
    "C redirect 307": (lambda: Answer(status=307, location="/v1beta/other", body=WARM), "failed"),
}


def timed(engine: Engine, shelter: uuid.UUID) -> tuple[float, dict[str, object], str]:
    started = time.monotonic()
    job = run_draft(engine, shelter, dict(TOOLS))
    return time.monotonic() - started, job.data["draft"], row_text(job)


def test_a_no_key_gives_the_template_draft_in_time(
    engine: Engine, shelter: uuid.UUID, monkeypatch: pytest.MonkeyPatch
) -> None:
    answer = reply('{"template": "warm"}')
    with real_model(monkeypatch, answer):
        monkeypatch.delenv("GEMINI_API_KEY")
        seconds, draft, _ = timed(engine, shelter)

    assert answer.seen == []
    assert (draft["source"], draft["fallback"]) == ("template", "unavailable")
    assert draft["parts"] == template_parts(FACTS)
    assert seconds < JOB_SECONDS


@pytest.mark.parametrize(("make", "code"), CASES.values(), ids=CASES.keys())
def test_a_failed_gemini_gives_the_template_draft_in_time(
    engine: Engine,
    shelter: uuid.UUID,
    monkeypatch: pytest.MonkeyPatch,
    make: Callable[[], Answer],
    code: str,
) -> None:
    answer = make()
    monkeypatch.setenv("DRAFT_MODEL", "b89t-model")
    with real_model(monkeypatch, answer):
        seconds, draft, text = timed(engine, shelter)

    # One request, to the URL of the model only: no request to the redirect target.
    assert [seen["path"] for seen in answer.seen] == ["/v1beta/models/b89t-model:generateContent"]
    assert (draft["source"], draft["fallback"]) == ("template", code)
    assert draft["parts"] == template_parts(FACTS)
    if KEY in text:
        pytest.fail("The job has the key.", pytrace=False)
    assert seconds < JOB_SECONDS, f"the template draft came after {seconds:.2f} s"
