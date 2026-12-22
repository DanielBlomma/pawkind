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

WRONG_KEY = b'{"error": {"code": 400, "message": "API key not valid.", "status": "INVALID"}}'
CASES: dict[str, Callable[[], Answer]] = {
    "wrong key": lambda: Answer(status=400, body=WRONG_KEY),
    "http 500": lambda: Answer(status=500),
    "redirect": lambda: Answer(status=302, location="/v1beta/other"),
    "no answer": lambda: Answer(delay=2, body=reply('{"template": "warm"}').body),
    "ai draft": lambda: reply('{"template": "warm"}'),
}


@pytest.mark.parametrize("make", CASES.values(), ids=CASES.keys())
def test_the_key_is_not_in_a_log_or_an_output(
    engine: Engine,
    shelter: uuid.UUID,
    monkeypatch: pytest.MonkeyPatch,
    capfd: pytest.CaptureFixture[str],
    caplog: pytest.LogCaptureFixture,
    make: Callable[[], Answer],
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
