"""The decisions of the moderator (B-26). Only this module sets a campaign to "rejected".

A decision changes the record, adds one AuditEvent and the reason of a rejection, in the
transaction of the caller. A decision is only for a record in the review queue.
"""

import uuid
from typing import Literal

from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.campaigns import queries
from app.campaigns.schemas import CampaignDetail
from app.db.models import AuditEvent, Campaign, CampaignReport, DecisionReason, Shelter

Action = Literal["approve", "reject"]
# The verification source of an editor campaign: the moderator checked its evidence file (B-83).
CHECKED_EVIDENCE = {
    "en": "Evidence of the need from the shelter, checked by the PawKind moderator",
    "ms": "Bukti keperluan daripada pusat perlindungan, disemak oleh moderator PawKind",
}


class NotInQueue(Exception):
    """The record is not in the review queue, so it gets no decision."""


class Incomplete(Exception):
    """The campaign does not have all the fields of a public campaign page."""


def _record(
    session: Session,
    moderator: uuid.UUID,
    target: Shelter | Campaign,
    action: str,
    reason: str | None,
) -> None:
    kind = "shelter" if isinstance(target, Shelter) else "campaign"
    event = AuditEvent(
        id=uuid.uuid4(),
        shelter_id=target.id if isinstance(target, Shelter) else target.shelter_id,
        actor_moderator_id=moderator,
        action=f"{kind}.{action}",
        target_type=kind,
        target_id=target.id,
    )
    session.add(event)
    if reason is not None:
        session.add(DecisionReason(audit_event_id=event.id, reason=reason))


def _locked[T: (Shelter, Campaign)](session: Session, model: type[T], slug: str) -> T:
    """The record of the slug, locked until the end of the transaction. LookupError if unknown."""
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    if "\x00" in slug:
        raise LookupError(slug)
    found = session.scalar(select(model).where(model.slug == slug).with_for_update())
    if found is None:
        raise LookupError(slug)
    return found


def decide_shelter(
    session: Session, moderator: uuid.UUID, slug: str, action: Action, reason: str | None = None
) -> None:
    """Approve: the shelter can publish. Reject: it gets the status rejected and cannot publish."""
    shelter = _locked(session, Shelter, slug)
    if shelter.review_status != "waiting_for_review":
        raise NotInQueue(slug)
    shelter.review_status = "approved" if action == "approve" else "rejected"
    _record(session, moderator, shelter, action, reason)


def _complete(session: Session, campaign: Campaign) -> bool:
    """True when the campaign has each field of a public campaign page (CampaignDetail)."""
    row = session.execute(queries.cards().where(Campaign.id == campaign.id)).one()
    try:
        CampaignDetail.model_validate(queries.detail_fields(session, row))
    except ValidationError:
        return False
    return True


def decide_campaign(
    session: Session, moderator: uuid.UUID, slug: str, action: Action, reason: str | None = None
) -> None:
    """Approve a campaign in review: it becomes published. Approve a reported campaign: it stays
    published. Reject: it gets the status rejected. Each decision closes the open reports.
    """
    campaign = _locked(session, Campaign, slug)
    reports = list(
        session.scalars(
            select(CampaignReport)
            .where(CampaignReport.campaign_id == campaign.id, CampaignReport.closed_at.is_(None))
            .with_for_update()
        )
    )
    if campaign.status != "in_review" and not (campaign.status == "published" and reports):
        raise NotInQueue(slug)
    if action == "reject":
        campaign.status = "rejected"
    elif campaign.status == "in_review":
        # Before the check, because a public campaign page has the published time.
        campaign.published_at = session.scalar(select(func.now()))
        if campaign.locale is not None and campaign.verification is None:
            campaign.verification = CHECKED_EVIDENCE  # An editor campaign (B-66).
        if not _complete(session, campaign):
            raise Incomplete(slug)
        campaign.status = "published"
    for report in reports:
        report.closed_at = func.now()
    _record(session, moderator, campaign, action, reason)
