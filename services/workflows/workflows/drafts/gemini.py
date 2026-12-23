"""The real model client: the generateContent API of Google Gemini, with aiohttp.

The key comes from GEMINI_API_KEY. It goes only in the header x-goog-api-key, never in the URL,
an error, a log or the data of a job. The client does not follow a redirect (SR-10): a redirect
is a failure, and the workflow gives the template draft.
"""

import asyncio
import os
from dataclasses import dataclass, field
from typing import Any

import aiohttp

from workflows.drafts.model import ModelError, ModelReply, ModelRequest

BASE = "https://generativelanguage.googleapis.com/v1beta"
DEFAULT_MODEL = "gemini-3.8-flash"


def url(name: str) -> str:
    return f"{BASE}/models/{name}:generateContent"


def body(request: ModelRequest) -> dict[str, Any]:
    return {
        "systemInstruction": {"parts": [{"text": request.system}]},
        "contents": [{"role": "user", "parts": [{"text": request.user}]}],
        "generationConfig": {
            # The limit includes the thought tokens of the model.
            "maxOutputTokens": request.max_tokens,
            "responseMimeType": "application/json",
            "responseJsonSchema": request.schema,
            "thinkingConfig": {"thinkingLevel": "LOW"},
        },
    }


def reply(payload: Any) -> ModelReply:
    """The text without the thought parts. A reply that did not stop normally is a failure."""
    try:
        candidate = payload["candidates"][0]
        parts = candidate["content"]["parts"]
        text = "".join(part["text"] for part in parts if not part.get("thought"))
        tokens = payload["usageMetadata"]["totalTokenCount"]
        stopped = candidate["finishReason"] == "STOP"
    except (KeyError, IndexError, TypeError, AttributeError):
        raise ModelError("failed") from None
    if not stopped or type(tokens) is not int or tokens < 0:
        raise ModelError("failed")
    return ModelReply(text, tokens)


async def post(target: str, key: str, payload: dict[str, Any], timeout: float) -> Any:
    """The JSON of the reply. The timeout is for the full request, also for a slow body."""
    headers = {"x-goog-api-key": key}
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=timeout)) as session:
        async with session.post(
            target, json=payload, headers=headers, allow_redirects=False
        ) as response:
            if response.status != 200:
                raise ModelError("failed")
            return await response.json(content_type=None)


@dataclass(frozen=True)
class GeminiModel:
    name: str
    key: str = field(repr=False)

    def complete(self, request: ModelRequest) -> ModelReply:
        try:
            data = asyncio.run(post(url(self.name), self.key, body(request), request.timeout))
        except TimeoutError:
            raise ModelError("timeout") from None
        except (aiohttp.ClientError, ValueError):
            raise ModelError("failed") from None
        return reply(data)


def from_env() -> GeminiModel | None:
    """The client, or None when GEMINI_API_KEY is not set. DRAFT_MODEL selects the model."""
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        return None
    return GeminiModel(os.environ.get("DRAFT_MODEL", "").strip() or DEFAULT_MODEL, key)
