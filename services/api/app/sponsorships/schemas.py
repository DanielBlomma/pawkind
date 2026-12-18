"""The request and the answer of a simulated sponsorship. They give the OpenAPI schema."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import AfterValidator, BeforeValidator, Field, WithJsonSchema

from app.campaigns.schemas import Strict
from app.donations.schemas import json_number

# The limits of one simulated sponsorship in MYR (#2329). Keep them the same as
# sponsorshipLimits in apps/web/lib/sponsorshipChoice.ts. A test compares the two.
SPONSOR_MIN = Decimal(100)
SPONSOR_MAX = Decimal(50_000)
MAX_CAMPAIGNS = 50

Amount = Annotated[
    Decimal,
    Field(ge=SPONSOR_MIN, le=SPONSOR_MAX, decimal_places=2, allow_inf_nan=False),
    BeforeValidator(json_number),
    WithJsonSchema(
        {
            "type": "number",
            "minimum": float(SPONSOR_MIN),
            "maximum": float(SPONSOR_MAX),
            "description": "MYR, with a maximum of two decimals.",
        }
    ),
]


def no_repeats(ids: list[str]) -> list[str]:
    if len(set(ids)) != len(ids):
        raise ValueError("Each campaign can be in the list one time only")
    return ids


Slug = Annotated[str, Field(max_length=100)]
CampaignIds = Annotated[
    list[Slug], Field(min_length=1, max_length=MAX_CAMPAIGNS), AfterValidator(no_repeats)
]


class SponsorshipIn(Strict):
    """One amount that splits in equal parts over the campaigns. No company name, no card data."""

    campaign_ids: CampaignIds  # The slugs of published campaigns.
    amount: Amount


class Sponsorship(Strict):
    """The record of a simulated sponsorship. A replay of the request gives the same answer."""

    reference: uuid.UUID
    campaign_ids: list[str]
    amount: float  # MYR
    created_at: datetime
    # Always true: no money moves (#2107).
    simulated: Literal[True]
