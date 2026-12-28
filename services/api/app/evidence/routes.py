"""The endpoints of the evidence file of a campaign (B-156). See docs/authz.md.

Only a member of the shelter of the campaign and the moderator read the file, in each status. The
open demo-shelter read of ShelterScope does not apply. No public endpoint gives the file, its
storage key or its name.
"""

import uuid

from fastapi import APIRouter, HTTPException, Request, Response, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import rate_limit
from app.campaigns.schemas import ErrorOut
from app.db.models import Campaign, Evidence
from app.evidence.file import answer, checked
from app.evidence.schemas import EvidenceStatus
from app.moderation.queries import target_id
from app.moderation.routes import ACCESS
from app.moderation.scope import ModeratorOnly
from app.photos.clean import TOO_LARGE_ANSWER
from app.photos.routes import Member, StorageDep
from app.photos.storage import Storage
from app.shelter_campaigns.routes import (
    LIMITED,
    READ,
    WRITE,
    NotCached,
    Responses,
    SessionDep,
    Writer,
    found,
)

router = APIRouter(tags=["evidence"])
OWN = "/shelters/{shelter_id}/campaigns/{campaign_id}/evidence"
NO_FILE = "Evidence file not found"
NOT_A_DRAFT = "Only a draft can get evidence"
HAS_A_FILE = "The campaign has a different evidence file"
MISSING: Responses = {
    404: {"model": ErrorOut, "description": "No such campaign, or no stored file."}
}
UPLOAD: Responses = {
    **WRITE,
    **LIMITED,
    409: {"model": ErrorOut, "description": "Not a draft, or it has a different file."},
    413: {"description": TOO_LARGE_ANSWER},
    415: {"description": "Wrong file type."},
    422: {"description": "Not a valid image or PDF."},
}


def evidence_of(session: Session, campaign_id: uuid.UUID) -> Evidence:
    """The evidence row of the campaign. A campaign of the editor has one (B-83)."""
    query = (
        select(Evidence)
        .where(Evidence.campaign_id == campaign_id)
        .order_by(Evidence.created_at, Evidence.id)
        .limit(1)
    )
    evidence = session.scalar(query)
    if evidence is None:
        raise HTTPException(status_code=404, detail=NO_FILE)
    return evidence


def file_of(session: Session, storage: Storage, campaign_id: uuid.UUID) -> Response:
    evidence = evidence_of(session, campaign_id)
    data = storage.read(evidence.storage_key) if evidence.storage_key else None
    if data is None:
        raise HTTPException(status_code=404, detail=NO_FILE)
    return answer(data, evidence.content_type)


@router.put(OWN, status_code=204, responses=UPLOAD)
def upload_evidence(
    shelter: Member,
    writer: Writer,
    campaign_id: str,
    file: UploadFile,
    session: SessionDep,
    storage: StorageDep,
    request: Request,
) -> None:
    """Keep the evidence file of a draft: a JPEG, PNG, WebP or PDF of up to 5 MB.

    The first stored file stays. The same file again (a retry after a lost answer) gives 204, and
    a different file gives 409. The storage key is fixed for the campaign, so a retry after a
    failed commit writes the same object again. The lock of the campaign row comes after the rate
    limit, because the rate limit commits. It stays until the commit, so a send to the review
    waits for it.
    """
    found(session, shelter, campaign_id)
    rate_limit.check(session, request, "evidence_upload", member=writer.email)
    campaign: Campaign = found(session, shelter, campaign_id, lock=True)
    if campaign.status != "draft":
        raise HTTPException(status_code=409, detail=NOT_A_DRAFT)
    evidence = evidence_of(session, campaign.id)
    data, content_type = checked(file.file)
    stored = storage.read(evidence.storage_key) if evidence.storage_key else None
    if stored is not None:
        if stored != data:
            raise HTTPException(status_code=409, detail=HAS_A_FILE)
        return
    key = f"shelters/{campaign.shelter_id}/campaigns/{campaign.id}/evidence"
    evidence.storage_key, evidence.content_type = key, content_type
    session.flush()
    storage.save(key, data, content_type)
    session.commit()


@router.get(OWN, response_class=Response, responses={**READ, 401: WRITE[401], **MISSING})
def read_evidence(
    shelter: Member, campaign_id: str, session: SessionDep, storage: StorageDep
) -> Response:
    """The evidence file of a campaign of the shelter, in each status."""
    return file_of(session, storage, found(session, shelter, campaign_id).id)


@router.get(
    f"{OWN}/status",
    responses={**READ, 401: WRITE[401], 404: WRITE[404]},
    dependencies=[NotCached],
)
def evidence_status(
    shelter: Member, campaign_id: str, session: SessionDep, storage: StorageDep
) -> EvidenceStatus:
    """Tells if the storage has the evidence file, without a read of the file."""
    campaign = found(session, shelter, campaign_id)
    query = select(Evidence.storage_key).where(
        Evidence.campaign_id == campaign.id, Evidence.storage_key.is_not(None)
    )
    key = session.scalar(query)
    return EvidenceStatus(saved=key is not None and storage.exists(key))


@router.get(
    "/moderation/campaigns/{campaign_id}/evidence",
    response_class=Response,
    responses={**ACCESS, **MISSING},
)
def moderator_evidence(
    moderator: ModeratorOnly, campaign_id: str, session: SessionDep, storage: StorageDep
) -> Response:
    """The evidence file of each campaign, for the moderator."""
    try:
        campaign = target_id(session, Campaign, campaign_id)
    except LookupError:
        raise HTTPException(status_code=404, detail="Campaign not found") from None
    return file_of(session, storage, campaign)
