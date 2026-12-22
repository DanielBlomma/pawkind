"""The bodies of the /donor endpoints (B-119). They give the OpenAPI schema."""

import uuid
from datetime import datetime

from app.campaigns.schemas import CampaignCard, LocalText, Strict, UpdateOut


class ClaimIn(Strict):
    """The receipt of a donation without login, and the claim token of the same browser."""

    reference: uuid.UUID
    claim_token: uuid.UUID


class DonorDonation(Strict):
    reference: uuid.UUID
    campaign_id: str  # The slug of the campaign.
    campaign_name: LocalText
    amount: float  # MYR, simulated (#2107).
    created_at: datetime


class DonorCampaign(CampaignCard):
    """A published campaign with a donation or a follow of the donor."""

    followed: bool
    newest_update: UpdateOut | None  # The newest progress update, or null.


class MyAnimals(Strict):
    """The page "My animals" of the logged-in donor: only the data of this donor."""

    donations: list[DonorDonation]  # Newest first.
    campaigns: list[DonorCampaign]  # In the creation sequence of the campaigns.
