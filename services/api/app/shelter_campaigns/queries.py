"""The database work of the campaign endpoints of a shelter (B-22). Each query is scoped by the
shelter. Each change adds one CampaignRevision, changes the status or adds one approved
ProgressUpdate (B-32), and adds one AuditEvent.
"""

from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

from sqlalchemy import exists, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.accounts import new_slug
from app.db.models import (
    Animal,
    AuditEvent,
    Campaign,
    CampaignRevision,
    Evidence,
    MediaAsset,
    Member,
    ProgressUpdate,
    Shelter,
)
from app.shelter_campaigns.schemas import Needed, NewCampaignIn, Parts, StoredFacts, UpdateIn
from app.shelter_campaigns.template import make_draft


def member_of(session: Session, shelter_slug: str, email: str) -> tuple[Member, Shelter]:
    """The member with this email and its shelter. The scope already proved that they agree."""
    query = (
        select(Member, Shelter)
        .join(Shelter, Member.shelter_id == Shelter.id)
        .where(Member.email == email, Shelter.slug == shelter_slug)
    )
    member, shelter = session.execute(query).one()
    return member, shelter


def owned(session: Session, shelter_slug: str, campaign_slug: str, lock: bool) -> Campaign | None:
    """The campaign only when the shelter owns it. With lock, it stays locked until the commit."""
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    if "\x00" in campaign_slug:
        return None
    query = (
        select(Campaign)
        .join(Shelter, Campaign.shelter_id == Shelter.id)
        .where(Shelter.slug == shelter_slug, Campaign.slug == campaign_slug)
    )
    return session.scalar(query.with_for_update(of=Campaign) if lock else query)


def newest(session: Session, campaign: Campaign) -> CampaignRevision | None:
    query = (
        select(CampaignRevision)
        .where(CampaignRevision.campaign_id == campaign.id)
        .order_by(CampaignRevision.number.desc())
        .limit(1)
    )
    return session.scalar(query)


def audit(session: Session, member: Member, action: str, revision: CampaignRevision) -> None:
    """Who (the member), when (created_at) and which revision (the target)."""
    session.add(
        AuditEvent(
            shelter_id=member.shelter_id,
            actor_member_id=member.id,
            action=action,
            target_type="campaign_revision",
            target_id=revision.id,
        )
    )


def add_revision(
    session: Session, member: Member, campaign: Campaign, content: dict[str, Any], action: str
) -> None:
    """A new revision with the next number, its audit event, and the text on the campaign."""
    last = session.scalar(
        select(func.max(CampaignRevision.number)).where(CampaignRevision.campaign_id == campaign.id)
    )
    revision = CampaignRevision(
        shelter_id=campaign.shelter_id,
        campaign_id=campaign.id,
        number=(last or 0) + 1,
        content=content,
    )
    session.add(revision)
    session.flush()
    locale, parts = content["locale"], content["parts"]
    campaign.name = {locale: parts["title"]}
    campaign.story = {locale: parts["story"]}
    campaign.purpose = {locale: parts["need"]}
    audit(session, member, action, revision)


def made(session: Session, member: Member, body: NewCampaignIn) -> Campaign | None:
    """The campaign of an earlier request with this key. The key is its id."""
    if body.key is None:
        return None
    query = select(Campaign).where(
        Campaign.id == body.key, Campaign.shelter_id == member.shelter_id
    )
    return session.scalar(query)


def create_once(session: Session, member: Member, body: NewCampaignIn) -> Campaign | None:
    """The campaign of this key: of a request before or at the same time, or a new one. None when a
    campaign of another shelter has the key.
    """
    campaign = made(session, member, body)
    if campaign is not None:
        return campaign
    try:
        with session.begin_nested():
            return create(session, member, body)
    except IntegrityError as error:
        if "pk_campaigns" not in str(error.orig):
            raise
    return made(session, member, body)


def create(session: Session, member: Member, body: NewCampaignIn) -> Campaign:
    """A new draft from the facts and its evidence row, with revision 1 from the template of the
    prototype. Edited parts that are not the template become revision 2, with its own audit event.
    """
    facts = body.facts
    animal = Animal(shelter_id=member.shelter_id, name=facts.animal_name, species=facts.species)
    session.add(animal)
    session.flush()
    campaign = Campaign(
        id=body.key or uuid4(),
        shelter_id=member.shelter_id,
        animal_id=animal.id,
        slug=new_slug(facts.animal_name, "campaign"),
        status="draft",
        name={},
        target_amount=facts.target,
        photo_sha256=body.photo_sha256,
        locale=body.locale,
    )
    session.add(campaign)
    session.flush()
    # Only the name and the type: the file comes later (app/evidence, B-156). Facts never change
    # after create, so this one row is the evidence of each revision in the review queue (B-83).
    session.add(
        Evidence(
            shelter_id=member.shelter_id,
            campaign_id=campaign.id,
            uri=facts.evidence.name,
            content_type=facts.evidence.type,
        )
    )
    parts = make_draft(body.locale, facts)
    add_revision(session, member, campaign, content(body.locale, facts, parts), "campaign.create")
    if body.parts is not None and body.parts != parts:
        edited = content(body.locale, facts, body.parts)
        add_revision(session, member, campaign, edited, "campaign.edit")
    return campaign


def missing(session: Session, campaign: Campaign, revision: CampaignRevision) -> list[Needed]:
    """The parts that a campaign needs before it goes to the moderator (B-66): the story, the place
    of the shelter and one photo. Empty when the campaign is complete.
    """
    place = session.scalar(select(Shelter.location).where(Shelter.id == campaign.shelter_id))
    photo = session.scalar(select(exists().where(MediaAsset.campaign_id == campaign.id)))
    story = revision.content["parts"].get("story")
    found: dict[Needed, bool] = {
        "story": bool(story),
        "place": place is not None,
        "photo": bool(photo),
    }
    return [part for part, present in found.items() if not present]


def content(locale: str, facts: StoredFacts, parts: Parts) -> dict[str, Any]:
    """The JSON of a revision: the locale, the source facts and the text."""
    return {
        "locale": locale,
        "facts": facts.model_dump(mode="json"),
        "parts": parts.model_dump(mode="json"),
    }


def listed(session: Session, shelter_slug: str) -> list[tuple[Campaign, CampaignRevision]]:
    """The campaigns of the shelter with a revision, newest first, each with its newest revision."""
    top = (
        select(func.max(CampaignRevision.number))
        .where(CampaignRevision.campaign_id == Campaign.id)
        .correlate(Campaign)
        .scalar_subquery()
    )
    query = (
        select(Campaign, CampaignRevision)
        .join(Shelter, Campaign.shelter_id == Shelter.id)
        .join(CampaignRevision, CampaignRevision.campaign_id == Campaign.id)
        .where(Shelter.slug == shelter_slug, CampaignRevision.number == top)
        .order_by(Campaign.created_at.desc(), Campaign.id.desc())
    )
    return [(campaign, revision) for campaign, revision in session.execute(query)]


# Malaysia has no summer time, so the date of a publication is the date in UTC+8.
MALAYSIA = timezone(timedelta(hours=8))


def add_update(
    session: Session, member: Member, campaign: Campaign, body: UpdateIn
) -> ProgressUpdate:
    """The approved update and its audit event: who approved it (the member) and when."""
    update = ProgressUpdate(
        shelter_id=campaign.shelter_id,
        campaign_id=campaign.id,
        published_on=datetime.now(MALAYSIA).date(),
        text={body.locale: body.text},
    )
    session.add(update)
    session.flush()
    session.add(
        AuditEvent(
            shelter_id=member.shelter_id,
            actor_member_id=member.id,
            action="update.approve",
            target_type="progress_update",
            target_id=update.id,
        )
    )
    return update
