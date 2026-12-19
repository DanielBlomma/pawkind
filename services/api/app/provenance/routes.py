"""The provenance endpoints of a campaign (B-32). See docs/authz.md.

A member of the shelter of the campaign reads it with the shelter path, and the moderator reads
each campaign with the moderation path. Both give the same answer. The demo shelter is not open
here: a visitor without login gets 401.
"""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.scope import CurrentMe, ShelterScope
from app.db.models import Campaign
from app.db.session import get_session
from app.moderation.routes import ACCESS
from app.moderation.scope import ModeratorOnly
from app.provenance.queries import provenance
from app.provenance.schemas import ProvenanceEntry
from app.shelter_campaigns import queries
from app.shelter_campaigns.routes import NOT_FOUND, READ, WRITE

router = APIRouter(tags=["provenance"])
SessionDep = Annotated[Session, Depends(get_session)]


def own_member(shelter: ShelterScope, me: CurrentMe) -> str:
    """The shelter of the path, only for a logged-in member of it (no open demo read)."""
    if me is None:
        raise HTTPException(status_code=401, detail="Login required")
    if me.shelter_id != shelter:
        raise HTTPException(status_code=403, detail="No access to this shelter")
    return shelter


@router.get(
    "/shelters/{shelter_id}/campaigns/{campaign_id}/provenance",
    responses={**READ, 404: WRITE[404]},
)
def shelter_provenance(
    shelter: Annotated[str, Depends(own_member)], campaign_id: str, session: SessionDep
) -> list[ProvenanceEntry]:
    """The AI workflow runs and the approvals of a campaign of the own shelter, oldest first."""
    campaign = queries.owned(session, shelter, campaign_id, lock=False)
    if campaign is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return provenance(session, campaign)


@router.get(
    "/moderation/campaigns/{campaign_id}/provenance",
    responses={**ACCESS, 404: WRITE[404]},
)
def moderator_provenance(
    moderator: ModeratorOnly, campaign_id: str, session: SessionDep
) -> list[ProvenanceEntry]:
    """The same provenance for the moderator, for each campaign."""
    # PostgreSQL text cannot have a NUL character, so such a slug is unknown.
    found = None
    if "\x00" not in campaign_id:
        found = session.scalar(select(Campaign).where(Campaign.slug == campaign_id))
    if found is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    return provenance(session, found)
