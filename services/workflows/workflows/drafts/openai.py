"""The real model client: the Chat Completions API of OpenAI, with aiohttp.

The key comes from OPENAI_API_KEY. It never goes into an error, a log or the data of a job.
"""

import asyncio
import os
from dataclasses import dataclass, field
from typing import Any

import aiohttp

from workflows.drafts.model import ModelError, ModelReply, ModelRequest

URL = "https://api.openai.com/v1/chat/completions"
DEFAULT_MODEL = "gpt-5.4-mini"


def body(name: str, request: ModelRequest) -> dict[str, Any]:
    return {
        "model": name,
        "messages": [
            {"role": "system", "content": request.system},
            {"role": "user", "content": request.user},
        ],
        "max_completion_tokens": request.max_tokens,
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": "draft", "strict": True, "schema": request.schema},
        },
    }


def reply(payload: Any) -> ModelReply:
    try:
        text = payload["choices"][0]["message"]["content"]
        tokens = int(payload["usage"]["total_tokens"])
    except (KeyError, IndexError, TypeError, ValueError):
        raise ModelError("failed") from None
    return ModelReply(text if isinstance(text, str) else "", tokens)


async def post(url: str, key: str, payload: dict[str, Any], timeout: float) -> Any:
    """The JSON of the reply. The timeout is for the full request, also for a slow body."""
    headers = {"Authorization": f"Bearer {key}"}
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=timeout)) as session:
        async with session.post(url, json=payload, headers=headers) as response:
            if response.status != 200:
                raise ModelError("failed")
            return await response.json(content_type=None)


@dataclass(frozen=True)
class OpenAIModel:
    name: str
    key: str = field(repr=False)

    def complete(self, request: ModelRequest) -> ModelReply:
        payload = body(self.name, request)
        try:
            data = asyncio.run(post(URL, self.key, payload, request.timeout))
        except TimeoutError:
            raise ModelError("timeout") from None
        except (aiohttp.ClientError, ValueError):
            raise ModelError("failed") from None
        return reply(data)


def from_env() -> OpenAIModel | None:
    """The client, or None when OPENAI_API_KEY is not set. DRAFT_MODEL selects the model."""
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        return None
    return OpenAIModel(os.environ.get("DRAFT_MODEL", "").strip() or DEFAULT_MODEL, key)
