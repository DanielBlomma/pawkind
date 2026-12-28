"""The bodies of the evidence endpoints (B-156). They give the OpenAPI schema."""

from app.campaigns.schemas import Strict


class EvidenceStatus(Strict):
    """saved: the storage has the evidence file of the campaign."""

    saved: bool
