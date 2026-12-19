"""The real model client: the Chat Completions API of OpenAI, with the standard library only.

The key comes from OPENAI_API_KEY. It never goes into an error, a log or the data of a job.
"""

import json
import os
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from typing import Any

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


@dataclass(frozen=True)
class OpenAIModel:
    name: str
    key: str = field(repr=False)

    def complete(self, request: ModelRequest) -> ModelReply:
        headers = {"Authorization": f"Bearer {self.key}", "Content-Type": "application/json"}
        data = json.dumps(body(self.name, request)).encode()
        http = urllib.request.Request(URL, data=data, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(http, timeout=request.timeout) as response:
                payload = json.load(response)
        except TimeoutError:
            raise ModelError("timeout") from None
        except urllib.error.URLError as error:
            code = "timeout" if isinstance(error.reason, TimeoutError) else "failed"
            raise ModelError(code) from None
        except (OSError, ValueError):
            raise ModelError("failed") from None
        return reply(payload)


def from_env() -> OpenAIModel | None:
    """The client, or None when OPENAI_API_KEY is not set. DRAFT_MODEL selects the model."""
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        return None
    return OpenAIModel(os.environ.get("DRAFT_MODEL", "").strip() or DEFAULT_MODEL, key)
