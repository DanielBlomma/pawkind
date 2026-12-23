from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.campaigns.schemas import ErrorOut
from app.db.session import get_session
from app.donations.queries import published_campaign
from app.donors import queries
from app.donors.schemas import ClaimIn, MyAnimals
from app.donors.scope import DonorOnly

router = APIRouter(prefix="/donor", tags=["donor"])
SessionDep = Annotated[Session, Depends(get_session)]
ACCESS: dict[int | str, dict[str, Any]] = {
    401: {"model": ErrorOut, "description": "Login required."},
    403: {"model": ErrorOut, "description": "The login is not of a donor."},
}
NOT_FOUND: dict[int | str, dict[str, Any]] = {
    404: {"model": ErrorOut, "description": "No published campaign has this id."}
}


@router.post(
    "/claims",
    status_code=204,
    responses={
        **ACCESS,
        404: {"model": ErrorOut, "description": "No receipt has this reference and token."},
        409: {"model": ErrorOut, "description": "Another donor account has the receipt."},
    },
)
def claim(body: ClaimIn, donor: DonorOnly, session: SessionDep) -> None:
    """Put the receipt of a donation without login into the account of the donor.

    Only the browser that made the donation has its claim token. A second claim of the same
    donor changes nothing.
    """
    result = queries.claim(session, donor, body.reference, body.claim_token)
    if result == "unknown":
        raise HTTPException(status_code=404, detail="Receipt not found")
    if result == "taken":
        raise HTTPException(status_code=409, detail="Receipt has another account")


@router.put("/follows/{campaign_id}", status_code=204, responses={**ACCESS, **NOT_FOUND})
def follow(campaign_id: str, donor: DonorOnly, session: SessionDep) -> None:
    """Follow a published campaign. A second follow changes nothing."""
    campaign = published_campaign(session, campaign_id)
    if campaign is None:
        raise HTTPException(status_code=404, detail="Campaign not found")
    queries.follow(session, donor, campaign)


@router.delete("/follows/{campaign_id}", status_code=204, responses=ACCESS)
def unfollow(campaign_id: str, donor: DonorOnly, session: SessionDep) -> None:
    """Stop the follow of a campaign. Without a follow it changes nothing."""
    if "\x00" not in campaign_id:  # PostgreSQL text cannot have a NUL character.
        queries.unfollow(session, donor, campaign_id)


@router.get("/animals", responses=ACCESS)
def my_animals(donor: DonorOnly, session: SessionDep) -> MyAnimals:
    """The page "My animals": the donations, the followed animals and the newest progress update
    of each campaign. Only the data of the logged-in donor.
    """
    return MyAnimals.model_validate(
        {
            "donations": queries.donations(session, donor),
            "campaigns": queries.campaigns(session, donor),
        }
    )
