"""The endpoints of the moderator (B-26). Each one uses ModeratorOnly. See docs/authz.md."""

from collections.abc import Callable
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.bot import sessions as bot_sessions
from app.campaigns.schemas import ErrorOut
from app.db.models import Campaign, Shelter
from app.db.session import get_session
from app.moderation import decisions, queries
from app.moderation.schemas import ApproveIn, HistoryEntry, Queue, RejectIn
from app.moderation.scope import ModeratorOnly
from app.photos.routes import StorageDep
from app.photos.storage import Storage, storage_opener
from app.shelter_campaigns import translations
from app.shelter_campaigns.schemas import InvalidOut

router = APIRouter(prefix="/moderation", tags=["moderation"])
SessionDep = Annotated[Session, Depends(get_session)]
StorageOpener = Annotated[Callable[[], Storage], Depends(storage_opener)]
ACCESS: dict[int | str, dict[str, Any]] = {
    401: {"model": ErrorOut, "description": "Login required."},
    403: {"model": ErrorOut, "description": "Only the moderator."},
}
DECISION = {
    **ACCESS,
    404: {"model": ErrorOut, "description": "No such shelter or campaign."},
    409: {"model": ErrorOut, "description": "Not in the queue, or not complete."},
}


def _decide(session: Session, decide: Callable[[], None]) -> None:
    """Run the decision and commit it. Each error changes nothing."""
    try:
        decide()
    except LookupError:
        raise HTTPException(status_code=404, detail="Not found") from None
    except decisions.NotInQueue:
        raise HTTPException(status_code=409, detail="Not in the review queue") from None
    except decisions.NoCause:
        raise HTTPException(status_code=422, detail="Type of help required") from None
    except decisions.TranslationPending:
        raise HTTPException(status_code=409, detail="The translation is in progress") from None
    except decisions.Incomplete:
        raise HTTPException(status_code=409, detail="The campaign is not complete") from None
    session.commit()


@router.get("/queue", responses=ACCESS)
def queue(moderator: ModeratorOnly, session: SessionDep, storage: StorageDep) -> Queue:
    """The new shelters, the campaigns in review, the reported campaigns and the flagged
    sessions, oldest first. It waits a short time while a translation is in progress (B-66).
    """
    translations.wait_while(session, lambda: queries.translation_pending(session))
    return Queue.model_validate(
        {
            "shelters": queries.waiting_shelters(session),
            "campaigns": queries.campaigns(session, storage, queries.IN_REVIEW),
            "reported": queries.campaigns(session, storage, queries.REPORTED),
            "flagged_sessions": bot_sessions.flagged(session),
        }
    )


@router.post("/shelters/{shelter_slug}/approve", status_code=204, responses=DECISION)
def approve_shelter(shelter_slug: str, moderator: ModeratorOnly, session: SessionDep) -> None:
    """Approve a shelter that waits for review. Then its members can publish."""
    _decide(session, lambda: decisions.decide_shelter(session, moderator, shelter_slug, "approve"))


@router.post("/shelters/{shelter_slug}/reject", status_code=204, responses=DECISION)
def reject_shelter(
    shelter_slug: str, body: RejectIn, moderator: ModeratorOnly, session: SessionDep
) -> None:
    """Reject a shelter that waits for review, with a reason. It cannot publish."""
    reject = decisions.decide_shelter
    _decide(session, lambda: reject(session, moderator, shelter_slug, "reject", body.reason))


APPROVE = {
    **DECISION,
    409: {
        "model": ErrorOut,
        "description": "Not in the queue, not complete, or the translation is in progress.",
    },
    422: {
        "model": ErrorOut | InvalidOut,
        "description": "No type of help for a campaign in review (B-66), or an invalid body.",
    },
}


@router.post("/campaigns/{campaign_id}/approve", status_code=204, responses=APPROVE)
def approve_campaign(
    campaign_id: str,
    moderator: ModeratorOnly,
    session: SessionDep,
    open_storage: StorageOpener,
    body: ApproveIn | None = None,
) -> None:
    """Publish a campaign in review, or keep a reported campaign published and close its reports.
    The moderator selects the type of help of a campaign in review that has none (B-66). A campaign
    in review with a stored evidence file gets a verified need (B-156).
    """
    cause = body.cause if body is not None else None
    approve = decisions.decide_campaign
    _decide(
        session,
        lambda: approve(session, moderator, campaign_id, "approve", None, cause, open_storage),
    )


@router.post("/campaigns/{campaign_id}/reject", status_code=204, responses=DECISION)
def reject_campaign(
    campaign_id: str, body: RejectIn, moderator: ModeratorOnly, session: SessionDep
) -> None:
    """Reject a campaign in review or a reported campaign, with a reason. It is not public."""
    reject = decisions.decide_campaign
    _decide(session, lambda: reject(session, moderator, campaign_id, "reject", body.reason))


def _history(
    session: Session, model: type[Shelter] | type[Campaign], slug: str
) -> list[HistoryEntry]:
    try:
        target = queries.target_id(session, model, slug)
    except LookupError:
        raise HTTPException(status_code=404, detail="Not found") from None
    kind = "shelter" if model is Shelter else "campaign"
    return [HistoryEntry.model_validate(e) for e in queries.history(session, kind, target)]


@router.get("/shelters/{shelter_slug}/history", responses={**ACCESS, 404: DECISION[404]})
def shelter_history(
    shelter_slug: str, moderator: ModeratorOnly, session: SessionDep
) -> list[HistoryEntry]:
    """The decisions about one shelter, oldest first."""
    return _history(session, Shelter, shelter_slug)


@router.get("/campaigns/{campaign_id}/history", responses={**ACCESS, 404: DECISION[404]})
def campaign_history(
    campaign_id: str, moderator: ModeratorOnly, session: SessionDep
) -> list[HistoryEntry]:
    """The decisions about one campaign, oldest first."""
    return _history(session, Campaign, campaign_id)
