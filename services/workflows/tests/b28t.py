"""Tester helpers for B-28: the real draft_model tool against a local stub of the Gemini API."""

import json
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from typing import Any

import pytest

from tests.model_server import Answer, gemini_body, serve
from workflows.drafts import gemini

# A random test value, never a real key. A test checks that it is not in the job row.
KEY = f"b28t-{uuid.uuid4().hex}"


def reply(content: str, tokens: int = 77) -> Answer:
    """An HTTP answer of the stub, as the generateContent API gives it."""
    return Answer(body=gemini_body(content, tokens))


@contextmanager
def real_model(monkeypatch: pytest.MonkeyPatch, answer: Answer) -> Iterator[Answer]:
    """The real client (from_env, GeminiModel, aiohttp) with the key set and the URL of the stub."""
    monkeypatch.setenv("GEMINI_API_KEY", KEY)
    with serve(answer) as base:
        monkeypatch.setattr(gemini, "BASE", base)
        yield answer


def row_text(job: Any) -> str:
    """All the stored values of the job row as one text."""
    return json.dumps([job.data, job.history, job.error], default=str)
