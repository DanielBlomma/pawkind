"""The answer of the provenance endpoints. Only fixed fields, never free text (B-32).

No email, no prompt, no text of the shelter, no reason of a decision and no job data.
"""

import uuid
from datetime import datetime
from typing import Literal

from app.campaigns.schemas import Strict

Kind = Literal["ai_draft", "revision_approval", "update_approval", "moderator_decision"]
Status = Literal["queued", "running", "succeeded", "failed", "timed_out", "approved", "rejected"]


class Approver(Strict):
    """Who approved: a member of the shelter or the moderator, by id only (never the email)."""

    role: Literal["member", "moderator"]
    id: uuid.UUID


class ProvenanceEntry(Strict):
    """One step in the history of a campaign.

    ai_draft: a run of the AI draft workflow; model_version is the model, null without a call.
    revision_approval: the member approved a revision ("Approve and publish").
    update_approval: the member approved a progress update.
    moderator_decision: the moderator approved or rejected the campaign.
    """

    type: Kind
    status: Status
    model_version: str | None
    at: datetime
    approved_by: Approver | None
