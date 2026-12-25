"""The validator: the reply of the model must be one known template id and nothing more.

The model writes no text. Thus a reply with any other field or value (for example an invented
fact) is rejected, and the workflow gives the template draft.
"""

import json

from workflows.drafts.templates import VARIANTS


def template_id(text: str) -> str | None:
    """The selected template, or None when the reply is not valid."""
    try:
        reply = json.loads(text)
    except (ValueError, RecursionError):  # RecursionError: the JSON is too deep.
        return None
    if not isinstance(reply, dict) or set(reply) != {"template"}:
        return None
    choice = reply["template"]
    return choice if isinstance(choice, str) and choice in VARIANTS else None
