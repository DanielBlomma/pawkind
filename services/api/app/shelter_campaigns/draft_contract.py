"""The contract between the API and the campaign draft workflow (B-28) in services/workflows.

The API adds the job, and the worker runs it. Both import these values from this one file. Only
standard library imports here, because the worker has no FastAPI.
"""

from datetime import timedelta

KIND = "campaign_draft"
NODE = "draft"
MAX_ATTEMPTS = 3
# The model timeout is 5 seconds (TIMEOUT_SECONDS of the worker), so the tries fit.
# The shelter waits a maximum of this time.
DEADLINE = timedelta(seconds=30)


def idempotency_key(campaign_id: object) -> str:
    """One draft job for each campaign."""
    return f"{KIND}:{campaign_id}"
