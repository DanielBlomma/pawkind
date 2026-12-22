"""The model interface. The workflow uses only this interface, not one provider."""

from dataclasses import dataclass
from typing import Any, Protocol

# The cost limit of one request. The thought tokens of the model are in it.
MAX_OUTPUT_TOKENS = 1024
# Less than the lease of the worker (1 minute), so that the node ends in time.
TIMEOUT_SECONDS = 20.0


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
