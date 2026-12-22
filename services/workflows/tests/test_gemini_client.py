"""The real model client: the request, the cost limit, the failures, the redirect and the key."""

import json
import uuid
from dataclasses import replace

import pytest

from tests.model_server import Answer, gemini_body, serve
from workflows.drafts import gemini
from workflows.drafts.model import MAX_OUTPUT_TOKENS, ModelError, ModelRequest

REQUEST = ModelRequest("the system", '{"animal_name": "Milo"}', {"type": "object"})
GOOD = gemini_body('{"template": "warm"}', tokens=99)


def client(key: str = "") -> gemini.GeminiModel:
    return gemini.GeminiModel("a-model", key or f"k{uuid.uuid4().hex}")


def test_a_reply_gives_the_text_and_the_tokens(monkeypatch: pytest.MonkeyPatch) -> None:
    answer = Answer(body=GOOD)
    model = client()
    with serve(answer) as base:
        monkeypatch.setattr(gemini, "BASE", base)
        reply = model.complete(REQUEST)

    assert (reply.text, reply.tokens) == ('{"template": "warm"}', 99)
    (seen,) = answer.seen
    assert seen["key"] == model.key
    assert seen["path"] == "/v1beta/models/a-model:generateContent"
    assert model.key not in seen["path"]
    assert seen["body"]["systemInstruction"] == {"parts": [{"text": "the system"}]}
    assert seen["body"]["contents"] == [{"role": "user", "parts": [{"text": REQUEST.user}]}]
    config = seen["body"]["generationConfig"]
    assert config["maxOutputTokens"] == MAX_OUTPUT_TOKENS
    assert config["responseMimeType"] == "application/json"
    assert config["responseJsonSchema"] == REQUEST.schema


def test_the_thought_parts_are_not_in_the_text(monkeypatch: pytest.MonkeyPatch) -> None:
    parts = [{"text": "Milo is blind.", "thought": True}, {"text": '{"template": "short"}'}]
    payload = {
        "candidates": [{"content": {"parts": parts}, "finishReason": "STOP"}],
        "usageMetadata": {"totalTokenCount": 50},
    }
    with serve(Answer(body=json.dumps(payload).encode())) as base:
        monkeypatch.setattr(gemini, "BASE", base)
        reply = client().complete(REQUEST)

    assert (reply.text, reply.tokens) == ('{"template": "short"}', 50)


@pytest.mark.parametrize("status", [301, 302, 307, 308])
def test_a_redirect_is_not_followed(monkeypatch: pytest.MonkeyPatch, status: int) -> None:
    # A 307 or 308 keeps the POST: a client that follows it sends a second request to the stub.
    answer = Answer(status=status, location="/v1beta/other", body=GOOD)
    model = client()
    with serve(answer) as base:
        monkeypatch.setattr(gemini, "BASE", base)
        with pytest.raises(ModelError) as error:
            model.complete(REQUEST)

    assert error.value.code == "failed"
    assert [seen["path"] for seen in answer.seen] == ["/v1beta/models/a-model:generateContent"]


@pytest.mark.parametrize(
    ("answer", "code"),
    [
        (Answer(status=429, body=b'{"error": {"status": "RESOURCE_EXHAUSTED"}}'), "failed"),
        (Answer(status=500), "failed"),
        (Answer(body=b"not json"), "failed"),
        (Answer(body=b'{"candidates": []}'), "failed"),
        (Answer(body=gemini_body('{"template": "wa', finish="MAX_TOKENS")), "failed"),
        (Answer(body=gemini_body("", finish="SAFETY")), "failed"),
        (Answer(body=gemini_body('{"template": "warm"}', tokens=-9)), "failed"),
        (Answer(body=GOOD.replace(b"99", b"12.7")), "failed"),
        (Answer(body=GOOD.replace(b"99", b"true")), "failed"),
        (Answer(body=GOOD.replace(b"99", b'"99"')), "failed"),
        (Answer(delay=2, body=GOOD), "timeout"),
    ],
)
def test_a_failure_gives_a_short_code_without_the_key(
    monkeypatch: pytest.MonkeyPatch, answer: Answer, code: str
) -> None:
    model = client()
    with serve(answer) as base:
        monkeypatch.setattr(gemini, "BASE", base)
        with pytest.raises(ModelError) as error:
            model.complete(replace(REQUEST, timeout=0.5))

    assert error.value.code == code
    assert error.value.__cause__ is None
    assert model.key not in f"{error.value!r} {error.value} {model!r}"


def test_the_client_needs_the_key_from_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("DRAFT_MODEL", raising=False)
    assert gemini.from_env() is None
    monkeypatch.setenv("GEMINI_API_KEY", " ")
    assert gemini.from_env() is None

    monkeypatch.setenv("GEMINI_API_KEY", "a-test-value")
    assert gemini.from_env() == gemini.GeminiModel("gemini-3.8-flash", "a-test-value")
    monkeypatch.setenv("DRAFT_MODEL", "another-model")
    assert gemini.from_env() == gemini.GeminiModel("another-model", "a-test-value")
