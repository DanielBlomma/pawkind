"""The photo endpoints of a campaign (B-23). See docs/authz.md.

Only a logged-in member of the owner shelter lists, reads, uploads or deletes the photos of a
campaign, in each status. The open demo-shelter read of ShelterScope does not apply to photos.
Everyone reads a photo of a published campaign. Else the answer is 404, so that nobody learns
that the file exists.
"""

from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Form, HTTPException, Request, Response, UploadFile
from pydantic import BaseModel

from app import rate_limit
from app.auth.scope import CurrentMe, ShelterScope
from app.campaigns.schemas import ErrorOut
from app.db.models import Campaign, MediaAsset
from app.photos import queries
from app.photos.clean import cleaned
from app.photos.storage import Storage, get_storage
from app.shelter_campaigns.routes import LIMITED, READ, WRITE, SessionDep, Writer, found

router = APIRouter(tags=["photos"])
OWN = "/shelters/{shelter_id}/campaigns/{campaign_id}/photos"
StorageDep = Annotated[Storage, Depends(get_storage)]
NOT_FOUND = "Photo not found"
SHA256 = r"^[0-9a-f]{64}$"
TOO_MANY = "Too many photos"  # Stable API error detail.
ERRORS = {
    **WRITE,
    **LIMITED,
    409: {"description": "The maximum number of photos, or the key of another campaign."},
    413: {"description": "Too large."},
    415: {"description": "Wrong file type."},
}
ERRORS[422] = {"description": "Not a valid image."}
PHOTO_DELETE = {
    **WRITE,
    409: {"model": ErrorOut, "description": "The last photo of a sent campaign."},
}


class PhotoOut(BaseModel):
    id: str
    content_type: str


def member(shelter: ShelterScope, me: CurrentMe) -> str:
    """The shelter of the path, only for a logged-in member of it (no open demo read)."""
    if me is None:
        raise HTTPException(status_code=401, detail="Login required")
    if me.role != "shelter_member" or me.shelter_id != shelter:
        raise HTTPException(status_code=403, detail="No access to this shelter")
    return shelter


Member = Annotated[str, Depends(member)]


def out(photo: MediaAsset) -> PhotoOut:
    return PhotoOut(id=str(photo.id), content_type=photo.content_type)


def file_of(storage: Storage, photo: MediaAsset | None, cache: str) -> Response:
    data = storage.read(photo.uri) if photo is not None else None
    if photo is None or data is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    headers = {"Cache-Control": cache, "X-Content-Type-Options": "nosniff"}
    return Response(content=data, media_type=photo.content_type, headers=headers)


@router.post(OWN, status_code=201, responses=ERRORS)
def upload_photo(
    shelter: Member,
    writer: Writer,
    campaign_id: str,
    file: UploadFile,
    session: SessionDep,
    storage: StorageDep,
    request: Request,
    key: Annotated[UUID | None, Form()] = None,
    photo_sha256: Annotated[str | None, Form(pattern=SHA256)] = None,
) -> PhotoOut:
    """Upload a JPEG, PNG or WebP photo. The API stores it encoded again, without metadata.

    The rate limit and the maximum number of photos apply before the API reads the image, so a
    refused upload decodes nothing. The lock of the campaign row comes after the rate limit,
    because the rate limit commits. It stays until the commit, so two uploads cannot both take
    the last free place.

    key and photo_sha256 (the hash of the selected file) come with the first photo of a new campaign
    (B-180). A retry with the same key and hash gives the stored photo. Another hash replaces it.
    """
    found(session, shelter, campaign_id)
    rate_limit.check(session, request, "photo_upload", member=writer.email)
    campaign: Campaign = found(session, shelter, campaign_id, lock=True)
    before = session.get(MediaAsset, key) if key else None
    if before is not None and before.campaign_id != campaign.id:
        raise HTTPException(status_code=409, detail="The key is in use")
    if before is not None and photo_sha256 in (None, campaign.photo_sha256):
        return out(before)
    if before is None and queries.photo_count(session, campaign) >= queries.MAX_CAMPAIGN_PHOTOS:
        raise HTTPException(status_code=409, detail=TOO_MANY)
    data, content_type, extension = cleaned(file.file)
    old = before.uri if before else None
    if before is not None:
        session.delete(before)
        session.flush()
    photo = queries.add_photo(session, campaign, content_type, extension, key or uuid4())
    # The duplicate check of the moderator compares the hash of the photo that the API keeps (B-33).
    campaign.photo_sha256 = photo_sha256 or campaign.photo_sha256
    storage.save(photo.uri, data, content_type)
    result, uri = out(photo), photo.uri
    session.commit()
    if old and old != uri:
        storage.delete(old)
    return result


@router.get(OWN, responses={**READ, 404: WRITE[404]})
def list_photos(shelter: Member, campaign_id: str, session: SessionDep) -> list[PhotoOut]:
    """The photos of a campaign of the shelter, oldest first."""
    return [out(p) for p in queries.campaign_photos(session, found(session, shelter, campaign_id))]


@router.get(OWN + "/{photo_id}", response_class=Response, responses={**READ, 404: WRITE[404]})
def read_photo(
    shelter: Member, campaign_id: str, photo_id: str, session: SessionDep, storage: StorageDep
) -> Response:
    """One photo of a campaign of the shelter, in each status (for the preview)."""
    photo = queries.photo_of(session, found(session, shelter, campaign_id), photo_id)
    return file_of(storage, photo, "private, no-store")


@router.delete(OWN + "/{photo_id}", status_code=204, responses=PHOTO_DELETE)
def delete_photo(
    shelter: Member,
    writer: Writer,
    campaign_id: str,
    photo_id: str,
    session: SessionDep,
    storage: StorageDep,
) -> None:
    """Delete a photo of a campaign of the shelter: the record, then the file. An editor campaign
    in review or published keeps its last photo, because the public page needs it (B-66).
    """
    campaign = found(session, shelter, campaign_id, lock=True)
    photo = queries.photo_of(session, campaign, photo_id)
    if photo is None:
        raise HTTPException(status_code=404, detail=NOT_FOUND)
    sent = campaign.locale is not None and campaign.status in ("in_review", "published")
    if sent and len(queries.campaign_photos(session, campaign)) == 1:
        raise HTTPException(status_code=409, detail="The campaign needs its last photo")
    key = photo.uri
    session.delete(photo)
    session.commit()
    storage.delete(key)


@router.get("/campaigns/{campaign_id}/photos/{photo_id}", response_class=Response)
def public_photo(
    campaign_id: str, photo_id: str, session: SessionDep, storage: StorageDep
) -> Response:
    """A photo of a published campaign. Each other status gives 404."""
    return file_of(storage, queries.public_photo(session, campaign_id, photo_id), "no-cache")
