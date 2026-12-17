import uuid
from typing import Any

from sqlalchemy import ForeignKey, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import TenantRecord


class Animal(TenantRecord):
    __tablename__ = "animals"

    name: Mapped[str] = mapped_column(String(100))
    species: Mapped[str] = mapped_column(String(50))


class MediaAsset(TenantRecord):
    """An image or another file of an animal or a campaign."""

    __tablename__ = "media_assets"

    animal_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("animals.id"))
    campaign_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("campaigns.id"))
    uri: Mapped[str] = mapped_column(String(2048))
    content_type: Mapped[str] = mapped_column(String(100))


class ModelResult(TenantRecord):
    """The output of a model for a media asset, for coaching only.

    A model result never gates, ranks or hides a campaign (the photo score is not donation intent).
    """

    __tablename__ = "model_results"

    media_asset_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("media_assets.id"))
    model_name: Mapped[str] = mapped_column(String(100))
    model_version: Mapped[str] = mapped_column(String(50))
    output: Mapped[dict[str, Any]] = mapped_column(JSONB)
