"""The model interface. The workflow uses only this interface, not one provider."""

from dataclasses import dataclass
from typing import Any, Protocol

# The cost limit of one request. The thought tokens of the model are in it.
MAX_OUTPUT_TOKENS = 1024
# The shelter must see the draft in less than 10 s: this timeout (aiohttp can round it up to about
# 6 s), plus the worker poll (1 s), plus the web poll (2.25 s). It is also less than the lease.
TIMEOUT_SECONDS = 5.0


@dataclass(frozen=True)
class ModelRequest:
    system: str
    user: str
    # The JSON schema of the reply.
    schema: dict[str, Any]
    max_tokens: int = MAX_OUTPUT_TOKENS
    timeout: float = TIMEOUT_SECONDS


@dataclass(frozen=True)
class ModelReply:
    text: str
    tokens: int


class ModelError(Exception):
    """The model failed. code is "timeout" or "failed", never a message with a secret."""

    def __init__(self, code: str) -> None:
        super().__init__(code)
        self.code = code


class TextModel(Protocol):
    @property
    def name(self) -> str: ...

    def complete(self, request: ModelRequest) -> ModelReply: ...
