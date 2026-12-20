"""Tester helpers for B-28: the real draft_model tool against a local stub of the OpenAI API."""

import json
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

import pytest

from tests.openai_server import Answer, serve
from workflows.drafts import openai

# A random test value, never a real key. A test checks that it is not in the job row.
KEY = f"b28t-{uuid.uuid4().hex}"


def reply(content: str, tokens: int = 77) -> Answer:
    """An HTTP answer of the stub, as the Chat Completions API gives it."""
    body = {"choices": [{"message": {"content": content}}], "usage": {"total_tokens": tokens}}
    return Answer(body=json.dumps(body).encode())


@contextmanager
def real_model(monkeypatch: pytest.MonkeyPatch, answer: Answer) -> Iterator[Answer]:
    """The real client (from_env, OpenAIModel, aiohttp) with the key set and the URL of the stub."""
    monkeypatch.setenv("OPENAI_API_KEY", KEY)
    with serve(answer) as url:
        monkeypatch.setattr(openai, "URL", url)
        yield answer


def row_text(job: Any) -> str:
    """All the stored values of the job row as one text."""
    return json.dumps([job.data, job.history, job.error], default=str)
