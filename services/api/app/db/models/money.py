import uuid
from decimal import Decimal

from sqlalchemy import CheckConstraint, ForeignKey, String, Uuid
from sqlalchemy.dialects.postgresql import ARRAY
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Record, TenantRecord
from app.db.types import Money

# The simulated payment methods (B-120): the same values as Method in app/donations/schemas.py.
METHOD_CHECK = "method IN ('duitnow_qr', 'card')"


class DonationSimulation(TenantRecord):
    """A simulated donation. It keeps only the amount and the simulated payment method: no card
    data and no donor details.
    """

    __tablename__ = "donation_simulations"
    __table_args__ = (CheckConstraint(METHOD_CHECK, name="method_is_known"),)

    campaign_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("campaigns.id"))
    amount: Mapped[Decimal] = mapped_column(Money)
    method: Mapped[str] = mapped_column(String(10), server_default="card")
    # The Idempotency-Key of the request: a uuid, so it cannot keep free text. The seed has none.
    idempotency_key: Mapped[uuid.UUID | None] = mapped_column(unique=True)


class SponsorPreference(Record):
    """A simulated sponsorship: one amount that splits in equal parts over the campaigns.

    It is not tenant-scoped, because the campaigns can belong to different shelters.
    """

    __tablename__ = "sponsor_preferences"

    amount: Mapped[Decimal] = mapped_column(Money)
    campaign_ids: Mapped[list[uuid.UUID]] = mapped_column(ARRAY(Uuid))
    # The Idempotency-Key of the request: a uuid, so it cannot keep free text.
    idempotency_key: Mapped[uuid.UUID | None] = mapped_column(unique=True)
