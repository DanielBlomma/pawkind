"""The database queries of the review queue and of the audit history (B-26)."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import ColumnElement, Select, exists, func, select
from sqlalchemy.orm import Session

from app.adoption import needs_extra_help
from app.campaigns.queries import first_image, stated_age
from app.db.models import (
    Animal,
    AuditEvent,
    Campaign,
    CampaignReport,
    DecisionReason,
    Evidence,
    Member,
    Moderator,
    Shelter,
    WorkflowRun,
)
from app.moderation import duplicates
from app.photos.storage import Storage
from app.shelter_campaigns import translations

OPEN = CampaignReport.closed_at.is_(None)


def waiting_shelters(session: Session) -> list[dict[str, Any]]:
    """The shelters that wait for review, oldest first, with the email of the first member."""
    email = (
        select(Member.email)
        .where(Member.shelter_id == Shelter.id)
        .order_by(Member.created_at, Member.email)
        .limit(1)
        .scalar_subquery()
    )
    query = (
        select(Shelter, email)
        .where(Shelter.review_status == "waiting_for_review")
        .order_by(Shelter.created_at, Shelter.slug)
    )
    return [
        {"id": s.slug, "name": s.name, "email": mail, "signed_up_at": s.created_at}
        for s, mail in session.execute(query)
    ]


def _evidence_rows(campaign_id: uuid.UUID) -> Select[Evidence]:
    """The evidence records of the campaign, oldest first."""
    return (
        select(Evidence)
        .where(Evidence.campaign_id == campaign_id)
        .order_by(Evidence.created_at, Evidence.id)
    )


def first_evidence(session: Session, campaign_id: uuid.UUID) -> Evidence | None:
    """The record of the evidence file (B-156). A campaign of the editor has one (B-83)."""
    return session.scalar(_evidence_rows(campaign_id).limit(1))


def _evidence(session: Session, storage: Storage, campaign: Campaign) -> list[dict[str, Any]]:
    rows = session.scalars(_evidence_rows(campaign.id))
    return [
        {
            "uri": e.uri,
            "content_type": e.content_type,
            "has_file": e.storage_key is not None and storage.exists(e.storage_key),
            "created_at": e.created_at,
        }
        for e in rows
    ]


def _reports(session: Session, campaign: Campaign) -> list[dict[str, Any]]:
    query = (
        select(CampaignReport)
        .where(CampaignReport.campaign_id == campaign.id, OPEN)
        .order_by(CampaignReport.created_at, CampaignReport.id)
    )
    rows = session.scalars(query)
    return [{"reason": r.reason, "note": r.note, "created_at": r.created_at} for r in rows]


def _campaign_item(
    session: Session,
    storage: Storage,
    found: dict[uuid.UUID, list[dict[str, Any]]],
    row: tuple[Campaign, Animal, Shelter, str | None, str | None, WorkflowRun | None, datetime],
) -> dict[str, Any]:
    campaign, animal, shelter, image, age, job, now = row
    return {
        "id": campaign.slug,
        "status": campaign.status,
        "locale": campaign.locale,
        "translation": translations.state_of(job, now),
        "name": campaign.name,
        "shelter": {"id": shelter.slug, "name": shelter.name},
        "animal": {"name": animal.name, "species": animal.species},
        "cause": campaign.cause,
        "target": campaign.target_amount,
        "purpose": campaign.purpose,
        "verification": campaign.verification,
        "story": campaign.story,
        "needs_extra_help": needs_extra_help(animal.species, campaign.story, image, age),
        "evidence": _evidence(session, storage, campaign),
        "reports": _reports(session, campaign),
        "duplicates": found.get(campaign.id, []),
    }


def campaigns(
    session: Session, storage: Storage, where: ColumnElement[bool]
) -> list[dict[str, Any]]:
    """The campaigns of the condition, oldest first, with the evidence, the open reports, the
    possible duplicates (B-33) and the translation job (B-66). The text and the state of the job
    come from one statement, thus from one snapshot of the database.
    """
    query = (
        select(Campaign, Animal, Shelter, first_image(), stated_age(), WorkflowRun, func.now())
        .join(Animal, Campaign.animal_id == Animal.id)
        .join(Shelter, Campaign.shelter_id == Shelter.id)
        .outerjoin(WorkflowRun, translations.job_of_campaign())
        .where(where)
        .order_by(Campaign.created_at, Campaign.id)
    )
    rows = session.execute(query).all()
    found = duplicates.find(session, [row[0].id for row in rows])
    return [_campaign_item(session, storage, found, row) for row in rows]


IN_REVIEW = Campaign.status == "in_review"


def translation_pending(session: Session) -> bool:
    """True while a campaign in review has a translation job that runs before its deadline."""
    running = WorkflowRun.state.in_(translations.PENDING) & (WorkflowRun.deadline_at > func.now())
    query = select(Campaign.id).join(WorkflowRun, translations.job_of_campaign())
    return session.scalar(select(query.where(IN_REVIEW, running).exists())) is True


REPORTED = (Campaign.status == "published") & exists().where(
    CampaignReport.campaign_id == Campaign.id, OPEN
)


def target_id(session: Session, model: type[Shelter] | type[Campaign], slug: str) -> uuid.UUID:
    """The id of the shelter or campaign of the slug. LookupError when it is unknown."""
    found = None if "\x00" in slug else session.scalar(select(model.id).where(model.slug == slug))
    if found is None:
        raise LookupError(slug)
    return found


def history(session: Session, kind: str, target: uuid.UUID) -> list[dict[str, Any]]:
    """The audit events of one shelter or campaign, oldest first, with the reason of a decision."""
    query = (
        select(AuditEvent, Moderator.email, DecisionReason.reason)
        .outerjoin(Moderator, AuditEvent.actor_moderator_id == Moderator.id)
        .outerjoin(DecisionReason, DecisionReason.audit_event_id == AuditEvent.id)
        .where(AuditEvent.target_type == kind, AuditEvent.target_id == target)
        .order_by(AuditEvent.created_at, AuditEvent.id)
    )
    return [
        {"action": e.action, "moderator": mail, "created_at": e.created_at, "reason": reason}
        for e, mail, reason in session.execute(query)
    ]
