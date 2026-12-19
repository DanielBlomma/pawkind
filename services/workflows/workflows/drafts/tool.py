"""The tool "draft_model": one request to the model. Its arguments are a ModelRequest.

The tool gives each failure as a short code in "error", so that the node gives the template:
"unavailable" (no model, for example no OPENAI_API_KEY), "timeout" or "failed".
"""

from collections.abc import Callable
from typing import Any

from workflows.drafts import openai
from workflows.drafts.model import ModelError, ModelRequest, TextModel

Tool = Callable[[dict[str, Any]], dict[str, Any]]


def model_tool(get_model: Callable[[], TextModel | None]) -> Tool:
    """The tool for a model. get_model gives None when no model is available."""

    def call(args: dict[str, Any]) -> dict[str, Any]:
        model = get_model()
        if model is None:
            return {"model": None, "text": None, "tokens": 0, "error": "unavailable"}
        try:
            reply = model.complete(ModelRequest(**args))
        except Exception as error:  # Each failure of the provider gives the template.
            code = error.code if isinstance(error, ModelError) else "failed"
            return {"model": model.name, "text": None, "tokens": 0, "error": code}
        return {"model": model.name, "text": reply.text, "tokens": reply.tokens, "error": None}

    return call


# The real tool reads the key from the environment at each call.
draft_model = model_tool(openai.from_env)
