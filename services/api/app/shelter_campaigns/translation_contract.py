"""The contract between the API and the campaign translation workflow (B-66) in services/workflows.

The API adds the job at the send to the moderator, and the worker runs it. Both import these
values from this one file. Only standard library imports here, because the worker has no FastAPI.
"""

from datetime import timedelta
from typing import Literal

KIND = "campaign_translation"
NODE = "translate"
MAX_ATTEMPTS = 3
# The model timeout is 20 seconds, so the tries fit. After the deadline the translation failed,
# and the moderator can approve the campaign with the original text.
DEADLINE = timedelta(minutes=5)
# The other language of the original text.
OTHER: dict[str, Literal["en", "ms"]] = {"en": "ms", "ms": "en"}


def idempotency_key(campaign_id: object) -> str:
    """One translation job for each campaign: a campaign goes to the moderator only once."""
    return f"{KIND}:{campaign_id}"
