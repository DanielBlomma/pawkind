"""The request and the receipt of a simulated donation. They give the OpenAPI schema."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BeforeValidator, Field, WithJsonSchema
from pydantic_core import PydanticCustomError

from app.campaigns.schemas import Strict

# The limits of one simulated donation in MYR (#2418). Keep them the same as amountLimits in
# apps/web/lib/donation.ts. A test compares the two.
AMOUNT_MIN = Decimal(5)
AMOUNT_MAX = Decimal(10_000)

# The simulated payment method (B-120). A request without a method is a card donation.
Method = Literal["duitnow_qr", "card"]


def json_number(value: object) -> object:
    """Only a JSON number: no text such as "25", and no true or false."""
    if isinstance(value, bool) or not isinstance(value, int | float):
        raise PydanticCustomError("number_type", "Input should be a number")
    return value


Amount = Annotated[
    Decimal,
    Field(ge=AMOUNT_MIN, le=AMOUNT_MAX, decimal_places=2, allow_inf_nan=False),
    BeforeValidator(json_number),
    WithJsonSchema(
        {
            "type": "number",
            "minimum": float(AMOUNT_MIN),
            "maximum": float(AMOUNT_MAX),
            "description": "MYR, with a maximum of two decimals.",
        }
    ),
]


class DonationIn(Strict):
    """A simulated donation to one published campaign. It has no card data and no donor details."""

    campaign_id: str = Field(max_length=100)  # The slug of the campaign.
    amount: Amount
    method: Method = "card"
    # A new random uuid of the browser for each donation, kept in the tab and never in a URL.
    # With it, the browser can put the receipt into a donor account later (B-119).
    claim_token: uuid.UUID | None = None


class Receipt(Strict):
    """The receipt of a simulated donation. A replay of the request gives the same receipt."""

    reference: uuid.UUID
    campaign_id: str
    amount: float  # MYR
    method: Method
    created_at: datetime
    # Always true: no money moves (#2107).
    simulated: Literal[True]
