"""B-89 criterion 4 (tester): the Gemini key is not in a log, the output or the job row of the
worker, also when Gemini refuses the key, fails, sends a redirect or does not answer in time.

The real path: the draft_model tool of TOOLS and the Gemini client against a local stub of the
Gemini API. The test never prints the key: a match gives a fixed message.
"""

import logging
import uuid
from collections.abc import Callable
from functools import partial

import pytest
from sqlalchemy import Engine

from tests.b28t import KEY, real_model, reply, row_text
from tests.drafts import run_draft
from tests.model_server import Answer
from workflows.drafts import prompt
from workflows.drafts.model import ModelRequest
from workflows.tools import TOOLS

WARM = reply('{"template": "warm"}').body
WRONG_KEY = b'{"error": {"code": 400, "message": "API key not valid.", "status": "INVALID"}}'
# The answer of the stub, and the source and the fallback code of the draft.
CASES: dict[str, tuple[Callable[[], Answer], str, str | None]] = {
    "wrong key": (lambda: Answer(status=400, body=WRONG_KEY), "template", "failed"),
    "http 500": (lambda: Answer(status=500), "template", "failed"),
    "redirect": (lambda: Answer(status=302, location="/v1beta/other"), "template", "failed"),
    "no answer": (lambda: Answer(delay=2, body=WARM), "template", "timeout"),
    "ai draft": (lambda: Answer(body=WARM), "model", None),
}


@pytest.mark.parametrize(("make", "source", "fallback"), CASES.values(), ids=CASES.keys())
def test_the_key_is_not_in_a_log_or_an_output(
    engine: Engine,
    shelter: uuid.UUID,
    monkeypatch: pytest.MonkeyPatch,
    capfd: pytest.CaptureFixture[str],
    caplog: pytest.LogCaptureFixture,
    make: Callable[[], Answer],
    source: str,
    fallback: str | None,
) -> None:
    monkeypatch.setattr(prompt, "ModelRequest", partial(ModelRequest, timeout=0.5))
    caplog.set_level(logging.DEBUG)
    with real_model(monkeypatch, make()) as answer:
        job = run_draft(engine, shelter, dict(TOOLS))

    assert [seen["key"] for seen in answer.seen] == [KEY], "the stub got the key in the header"
    out, err = capfd.readouterr()
    places = {"stdout": out, "stderr": err, "log": caplog.text, "job": row_text(job)}
    found = [place for place, text in places.items() if KEY in text]
    if found:
        pytest.fail(f"The key is in: {', '.join(found)}.", pytrace=False)
    assert job.state == "succeeded"
    assert (job.data["draft"]["source"], job.data["draft"]["fallback"]) == (source, fallback)
