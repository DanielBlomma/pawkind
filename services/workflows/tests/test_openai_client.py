"""The real model client: the request, the cost limit, the failures and the key."""

import json
import uuid
from dataclasses import replace

import pytest

from tests.openai_server import Answer, serve
from workflows.drafts import openai
from workflows.drafts.model import MAX_OUTPUT_TOKENS, ModelError, ModelRequest

REQUEST = ModelRequest("the system", '{"animal_name": "Milo"}', {"type": "object"})
GOOD = {
    "choices": [{"message": {"content": '{"template": "warm"}'}}],
    "usage": {"total_tokens": 99},
}


def client(key: str = "") -> openai.OpenAIModel:
    return openai.OpenAIModel("a-model", key or f"k{uuid.uuid4().hex}")


def test_a_reply_gives_the_text_and_the_tokens(monkeypatch: pytest.MonkeyPatch) -> None:
    answer = Answer(body=json.dumps(GOOD).encode())
    model = client()
    with serve(answer) as url:
        monkeypatch.setattr(openai, "URL", url)
        reply = model.complete(REQUEST)

    assert (reply.text, reply.tokens) == ('{"template": "warm"}', 99)
    (seen,) = answer.seen
    assert seen["auth"] == f"Bearer {model.key}"
    assert seen["body"]["model"] == "a-model"
    assert seen["body"]["max_completion_tokens"] == MAX_OUTPUT_TOKENS
    assert seen["body"]["response_format"]["json_schema"]["strict"] is True


@pytest.mark.parametrize(
    ("answer", "code"),
    [
        (Answer(status=429, body=b'{"error": {"code": "credit_balance_exhausted"}}'), "failed"),
        (Answer(status=500), "failed"),
        (Answer(body=b"not json"), "failed"),
        (Answer(body=b'{"choices": []}'), "failed"),
        (Answer(delay=2, body=json.dumps(GOOD).encode()), "timeout"),
    ],
)
def test_a_failure_gives_a_short_code_without_the_key(
    monkeypatch: pytest.MonkeyPatch, answer: Answer, code: str
) -> None:
    model = client()
    with serve(answer) as url:
        monkeypatch.setattr(openai, "URL", url)
        with pytest.raises(ModelError) as error:
            model.complete(replace(REQUEST, timeout=0.5))

    assert error.value.code == code
    assert error.value.__cause__ is None
    assert model.key not in f"{error.value!r} {error.value} {model!r}"


def test_the_client_needs_the_key_from_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("DRAFT_MODEL", raising=False)
    assert openai.from_env() is None
    monkeypatch.setenv("OPENAI_API_KEY", " ")
    assert openai.from_env() is None

    monkeypatch.setenv("OPENAI_API_KEY", "a-test-value")
    assert openai.from_env() == openai.OpenAIModel(openai.DEFAULT_MODEL, "a-test-value")
    monkeypatch.setenv("DRAFT_MODEL", "another-model")
    assert openai.from_env() == openai.OpenAIModel("another-model", "a-test-value")
