"""The public shelter list and the public page of each approved shelter (B-75). No login.

A shelter that waits for review, a rejected shelter and an unknown shelter give 404 and are not
in the list. The path has no {shelter_id}, because that name is for the member routes with
ShelterScope (tests/api/test_tenant_isolation.py).
"""

from fastapi import APIRouter, HTTPException, Response

from app.campaigns.schemas import ErrorOut
from app.db.models import Shelter
from app.photos.routes import StorageDep, file_of
from app.shelter_campaigns.routes import Responses, SessionDep
from app.shelter_pages import queries
from app.shelter_pages.pages import page_of
from app.shelter_pages.schemas import ShelterPage, ShelterSummary

router = APIRouter(prefix="/shelter-pages", tags=["shelter pages"])
NOT_FOUND: Responses = {
    404: {"model": ErrorOut, "description": "No approved shelter with this id."}
}


def found(session: SessionDep, shelter: str) -> Shelter:
    approved = queries.approved(session, shelter)
    if approved is None:
        raise HTTPException(status_code=404, detail="Shelter not found")
    return approved


@router.get("")
def list_shelters(session: SessionDep) -> list[ShelterSummary]:
    """Each approved shelter with its place and its number of published campaigns, also 0."""
    return [
        ShelterSummary(id=s.slug, name=s.name, place=s.location, campaigns=count)
        for s, count in queries.summaries(session)
    ]


@router.get("/{shelter}", responses=NOT_FOUND)
def get_page(shelter: str, session: SessionDep) -> ShelterPage:
    """The page of one approved shelter, with only the team persons who agree to be shown."""
    return page_of(session, found(session, shelter), public=True)


@router.get("/{shelter}/photos/{photo_id}", response_class=Response, responses=NOT_FOUND)
def page_photo(shelter: str, photo_id: str, session: SessionDep, storage: StorageDep) -> Response:
    """The shelter photo or the photo of a person with consent. Else 404."""
    photo = queries.page_photo(session, found(session, shelter), photo_id, consent_only=True)
    return file_of(storage, photo, "no-cache")
