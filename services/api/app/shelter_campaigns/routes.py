"""The campaign endpoints of a shelter (B-22). See docs/authz.md.

Each route uses ShelterScope: only a member of the shelter reads or changes its campaigns, and
everyone can read the demo shelter. Only a member of an approved shelter makes, edits or publishes
a campaign (#2715). Each change is one transaction with its AuditEvent.
"""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app import rate_limit
from app.auth.schemas import Me
from app.auth.scope import CurrentMe, ShelterScope
from app.campaigns.schemas import ErrorOut
from app.db.models import Campaign, CampaignRevision, Member
from app.db.session import get_session
from app.shelter_campaigns import queries, translations
from app.shelter_campaigns.schemas import (
    EditIn,
    IncompleteOut,
    InvalidOut,
    NewCampaignIn,
    Parts,
    PublishIn,
    RevisionOut,
    ShelterCampaign,
    ShelterUpdate,
    StoredFacts,
    UpdateIn,
)

router = APIRouter(prefix="/shelters/{shelter_id}/campaigns", tags=["shelter campaigns"])
SessionDep = Annotated[Session, Depends(get_session)]
NOT_FOUND = "Campaign not found"
Responses = dict[int | str, dict[str, Any]]
READ: Responses = {
    401: {"model": ErrorOut, "description": "Login required (not for the demo shelter)."},
    403: {"model": ErrorOut, "description": "The login is not of this shelter."},
}
WRITE: Responses = {
    401: {"model": ErrorOut, "description": "Login required."},
    403: {"model": ErrorOut, "description": "Not of this shelter, or the shelter is not approved."},
    404: {"model": ErrorOut, "description": "The shelter has no such campaign."},
    409: {"model": ErrorOut, "description": "Not a draft, or not the newest revision."},
}
LIMITED: Responses = {429: {"model": ErrorOut, "description": "Too many requests (B-33)."}}
UPDATE: Responses = {
    **WRITE,
    **LIMITED,
    409: {"model": ErrorOut, "description": "The campaign is not published."},
    422: {"description": "No approval (approved is not true), or the text is not valid."},
}


SEND: Responses = {
    **WRITE,
    422: {
        "model": IncompleteOut | InvalidOut,
        "description": "The campaign is not complete (missing), or the body is not valid.",
    },
}


def writer(session: SessionDep, shelter: ShelterScope, me: CurrentMe) -> Member:
    """The member of the request, only when the moderator approved its shelter."""
    if me is None:  # The scope gives no write access without login.
        raise HTTPException(status_code=401, detail="Login required")
    member, found = queries.member_of(session, shelter, me.email)
    if found.review_status == "rejected":
        raise HTTPException(status_code=403, detail="Shelter rejected")
    if found.review_status != "approved":
        raise HTTPException(status_code=403, detail="Waiting for review")
    return member


Writer = Annotated[Member, Depends(writer)]


def out(campaign: Campaign, revision: CampaignRevision) -> ShelterCampaign:
    content = revision.content
    return ShelterCampaign(
        id=campaign.slug,
        status=campaign.status,  # type: ignore[arg-type]
        created_at=campaign.created_at,
        locale=content["locale"],
        facts=StoredFacts.model_validate(content["facts"]),
        revision=RevisionOut(
            number=revision.number,
            parts=Parts.model_validate(content["parts"]),
            created_at=revision.created_at,
        ),
    )


def found(session: Session, shelter: str, campaign_id: str, lock: bool = False) -> Campaign:
    campaign = queries.owned(session, shelter, campaign_id, lock)
    if campaign is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return campaign


def answer(session: Session, campaign: Campaign) -> ShelterCampaign:
    revision = queries.newest(session, campaign)
    if revision is None:  # A seed campaign has no revision: it is not a campaign of the editor.
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return out(campaign, revision)


def not_cached(response: Response) -> None:
    """A member and a visitor get different answers, so no shared cache keeps one (B-156)."""
    response.headers["Cache-Control"] = "private, no-store"


NotCached = Depends(not_cached)


def shown(item: ShelterCampaign, shelter: str, me: Me | None) -> ShelterCampaign:
    """The campaign without the evidence name for the open read of the demo shelter (B-156)."""
    if me is None or me.shelter_id != shelter:
        item.facts.evidence = None
    return item


@router.get("", responses=READ, dependencies=[NotCached])
def list_campaigns(
    shelter: ShelterScope, me: CurrentMe, session: SessionDep
) -> list[ShelterCampaign]:
    """The campaigns that the shelter made in the editor, newest first, with the newest revision."""
    return [shown(out(*row), shelter, me) for row in queries.listed(session, shelter)]


@router.get("/{campaign_id}", responses={**READ, 404: WRITE[404]}, dependencies=[NotCached])
def get_campaign(
    shelter: ShelterScope, me: CurrentMe, campaign_id: str, session: SessionDep
) -> ShelterCampaign:
    """One campaign of the shelter with its newest revision."""
    return shown(answer(session, found(session, shelter, campaign_id)), shelter, me)


@router.post("", status_code=201, responses={**WRITE, **LIMITED})
def create_campaign(
    shelter: ShelterScope,
    member: Writer,
    body: NewCampaignIn,
    session: SessionDep,
    request: Request,
) -> ShelterCampaign:
    """A new draft from the source facts. Revision 1 is the template of the prototype (#2132).
    Edited parts (a draft of the tab of the waiting time) become revision 2 in the same transaction.
    A retry after a lost answer has the same key, and gives the same campaign (B-180).
    """
    rate_limit.check(session, request, "campaign_new", member=member.email)
    campaign = queries.create_once(session, member, body)
    if campaign is None:
        raise HTTPException(status_code=409, detail="The key is in use")
    result = answer(session, campaign)
    session.commit()
    return result


@router.post("/{campaign_id}/revisions", status_code=201, responses={**WRITE, **LIMITED})
def edit_campaign(
    shelter: ShelterScope,
    member: Writer,
    campaign_id: str,
    body: EditIn,
    session: SessionDep,
    request: Request,
) -> ShelterCampaign:
    """Save an edit of a draft as a new revision. Only a draft can be edited."""
    rate_limit.check(session, request, "campaign_revision", member=member.email)
    campaign = found(session, shelter, campaign_id, lock=True)
    last = queries.newest(session, campaign)
    if last is None or campaign.status != "draft":
        raise HTTPException(status_code=409, detail="Only a draft can be edited")
    content = {**last.content, "parts": body.parts.model_dump(mode="json")}
    queries.add_revision(session, member, campaign, content, "campaign.edit")
    result = answer(session, campaign)
    session.commit()
    return result


@router.post("/{campaign_id}/publish", response_model=ShelterCampaign, responses=SEND)
def publish_campaign(
    shelter: ShelterScope, member: Writer, campaign_id: str, body: PublishIn, session: SessionDep
) -> ShelterCampaign | JSONResponse:
    """Approve and publish the newest revision: the campaign goes to the review of the moderator.
    A campaign without its story, the place of the shelter or a photo stays a draft (B-66).
    """
    campaign = found(session, shelter, campaign_id, lock=True)
    last = queries.newest(session, campaign)
    if last is None or campaign.status != "draft":
        raise HTTPException(status_code=409, detail="Only a draft can be published")
    if body.revision != last.number:
        raise HTTPException(status_code=409, detail="Not the newest revision")
    missing = queries.missing(session, campaign, last)
    if missing:
        refusal = IncompleteOut(detail="Campaign incomplete", missing=missing)
        return JSONResponse(status_code=422, content=refusal.model_dump())
    campaign.status = "in_review"
    queries.audit(session, member, "campaign.publish", last)
    translations.start(session, campaign, last)
    session.flush()
    result = out(campaign, last)
    session.commit()
    # The worker on Cloud Run gets CPU time for the translation during this wait (B-81).
    translations.wait_for(session, campaign)
    return result


@router.post("/{campaign_id}/updates", status_code=201, responses=UPDATE)
def add_update(
    shelter: ShelterScope,
    member: Writer,
    campaign_id: str,
    body: UpdateIn,
    session: SessionDep,
    request: Request,
) -> ShelterUpdate:
    """Keep a progress update that the member approved after the preview (B-32, #2330). Only a
    published campaign gets updates. The public campaign page (GET /campaigns/{id}) shows it.
    """
    rate_limit.check(session, request, "campaign_write", member=member.email)
    campaign = found(session, shelter, campaign_id, lock=True)
    if campaign.status != "published":
        raise HTTPException(status_code=409, detail="Only a published campaign gets updates")
    update = queries.add_update(session, member, campaign, body)
    result = ShelterUpdate(date=update.published_on, locale=body.locale, text=body.text)
    session.commit()
    return result
