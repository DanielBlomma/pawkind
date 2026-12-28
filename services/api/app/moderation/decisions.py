"""The decisions of the moderator (B-26). Only this module sets a campaign to "rejected".

A decision changes the record, adds one AuditEvent and the reason of a rejection, in the
transaction of the caller. A decision is only for a record in the review queue.
"""

import uuid
from collections.abc import Callable
from typing import Literal

from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.campaigns import queries
from app.campaigns.schemas import CampaignDetail
from app.db.models import AuditEvent, Campaign, CampaignReport, DecisionReason, Shelter
from app.moderation.queries import first_evidence
from app.photos.storage import Storage, get_storage
from app.shelter_campaigns import translations

Action = Literal["approve", "reject"]


class NotInQueue(Exception):
    """The record is not in the review queue, so it gets no decision."""


class NoCause(Exception):
    """A campaign in review has no type of help, and the approval gives none (B-66)."""


class TranslationPending(Exception):
    """The translation of the campaign is in progress (B-66). The moderator must see the
    translation or its failure before the approval.
    """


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


def _has_evidence_file(
    session: Session, open_storage: Callable[[], Storage], campaign: Campaign
) -> bool:
    """True when the moderator can open the evidence file of the campaign from the queue (B-156)."""
    evidence = first_evidence(session, campaign.id)
    key = evidence.storage_key if evidence else None
    return key is not None and open_storage().exists(key)


def decide_campaign(
    session: Session,
    moderator: uuid.UUID,
    slug: str,
    action: Action,
    reason: str | None = None,
    cause: str | None = None,
    open_storage: Callable[[], Storage] = get_storage,
) -> None:
    """Approve a campaign in review: it becomes published. Approve a reported campaign: it stays
    published. Reject: it gets the status rejected. Each decision closes the open reports.
    The cause (type of help) of an approval is kept only on a campaign in review (B-66),
    and only its approval with a stored evidence file makes the need verified (B-156). Only that
    approval opens the storage.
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
        campaign.cause = cause or campaign.cause
        if campaign.cause is None:
            raise NoCause(slug)
        if translations.is_pending(translations.of(session, campaign)):
            raise TranslationPending(slug)
        if not campaign.verification and _has_evidence_file(session, open_storage, campaign):
            campaign.verification = queries.EVIDENCE_APPROVED
        campaign.published_at = session.scalar(select(func.now()))
        if not _complete(session, campaign):
            raise Incomplete(slug)
        campaign.status = "published"
    for report in reports:
        report.closed_at = func.now()
    _record(session, moderator, campaign, action, reason)
