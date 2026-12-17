"""All models. Import this package to register each table in Base.metadata."""

from app.db.models.animal import Animal, MediaAsset, ModelResult
from app.db.models.campaign import Campaign, CampaignRevision, Evidence, ProgressUpdate
from app.db.models.money import DonationSimulation, SponsorPreference
from app.db.models.operations import AuditEvent, WorkflowRun
from app.db.models.shelter import Member, Shelter

__all__ = [
    "Animal",
    "AuditEvent",
    "Campaign",
    "CampaignRevision",
    "DonationSimulation",
    "Evidence",
    "MediaAsset",
    "Member",
    "ModelResult",
    "ProgressUpdate",
    "Shelter",
    "SponsorPreference",
    "WorkflowRun",
]
