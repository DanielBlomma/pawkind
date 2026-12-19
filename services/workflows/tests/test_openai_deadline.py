"""The timeout of the real client is for the full request, also when the body comes slowly."""

import json
import time
import uuid
from dataclasses import dataclass, replace
from datetime import timedelta

import pytest
from sqlalchemy import Engine

from tests.drafts import FAST_DRAFT, run_draft, stub_tools, template_parts
from tests.openai_server import Answer, serve
from workflows.drafts import openai
from workflows.drafts.model import ModelError, ModelReply, ModelRequest
from workflows.drafts.tool import model_tool

GOOD = {"choices": [{"message": {"content": '{"template": "warm"}'}}], "usage": {"total_tokens": 9}}
# Each byte comes after 0.02 s: the full body takes more than 1.5 s.
SLOW = Answer(body=json.dumps(GOOD).encode(), drip=0.02)


@dataclass(frozen=True)
class ShortTimeout:
    """The real client with a timeout of 0.3 s in place of TIMEOUT_SECONDS."""

    model: openai.OpenAIModel
    name: str = "slow-model"

    def complete(self, request: ModelRequest) -> ModelReply:
        return self.model.complete(replace(request, timeout=0.3))


def slow_model() -> ShortTimeout:
    return ShortTimeout(openai.OpenAIModel("a-model", f"k{uuid.uuid4().hex}"))


def test_a_slow_body_gives_a_timeout(monkeypatch: pytest.MonkeyPatch) -> None:
    with serve(replace(SLOW, seen=[])) as url:
        monkeypatch.setattr(openai, "URL", url)
        started = time.monotonic()
        with pytest.raises(ModelError) as error:
            slow_model().complete(ModelRequest("s", "{}", {}))
        seconds = time.monotonic() - started

    assert error.value.code == "timeout"
    assert seconds < 1.0


def test_a_slow_model_gives_the_template_before_the_lease_ends(
    engine: Engine, shelter: uuid.UUID, monkeypatch: pytest.MonkeyPatch
) -> None:
    model = slow_model()
    with serve(replace(SLOW, seen=[])) as url:
        monkeypatch.setattr(openai, "URL", url)
        tools = {**stub_tools(None), "draft_model": model_tool(lambda: model)}
        job = run_draft(engine, shelter, tools, lease=timedelta(seconds=1))

    draft = job.data["draft"]
    assert (job.state, job.attempts) == ("succeeded", 1)
    assert (draft["fallback"], draft["model"]) == ("timeout", "slow-model")
    assert draft["parts"] == template_parts()
    assert FAST_DRAFT.tools == frozenset({"draft_model"})
