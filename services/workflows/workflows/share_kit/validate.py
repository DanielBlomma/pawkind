"""The validator: the reply of the model must be one known template id for each network, and
nothing more.

The model writes no text. Thus a reply with any other field or value (for example a new fact, an
extra or duplicate key, or an unknown id) is rejected, and each network gets its standard text.
"""

import json
from typing import Any

from workflows.share_kit.templates import NETWORKS, TEMPLATES, Network


class Duplicate(ValueError):
    """The reply has the same key two times."""


def _unique(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    if len({key for key, _ in pairs}) != len(pairs):
        raise Duplicate
    return dict(pairs)


def template_ids(text: str) -> dict[Network, str] | None:
    """The selected template of each network, or None when the reply is not valid."""
    try:
        reply = json.loads(text, object_pairs_hook=_unique)
    except (ValueError, RecursionError):  # RecursionError: JSON that is too deep.
        return None
    if not isinstance(reply, dict) or set(reply) != set(NETWORKS):
        return None
    for network in NETWORKS:
        choice = reply[network]
        if not isinstance(choice, str) or choice not in TEMPLATES[network]:
            return None
    return {network: reply[network] for network in NETWORKS}
