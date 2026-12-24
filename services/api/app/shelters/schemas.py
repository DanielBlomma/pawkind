"""The donation list of one campaign for the shelter that owns it. It gives the OpenAPI schema."""

from datetime import datetime

from app.campaigns.schemas import Strict
from app.places import Place


class DonationOut(Strict):
    """One recorded donation: only the time and the amount, with no donor details."""

    created_at: datetime
    amount: float  # MYR
    # True for a demo donation of the seed, false for a simulated donation of a donor (#2127).
    demo: bool


class CampaignDonations(Strict):
    campaign_id: str  # The slug of the campaign.
    raised: float  # MYR, the same value as the public campaign data.
    donations: list[DonationOut]  # Newest first.


class PlaceIn(Strict):
    """The place of the shelter: one state or federal territory of Malaysia (#2749)."""

    place: Place
