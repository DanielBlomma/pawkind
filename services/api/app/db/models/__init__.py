"""All models. Import this package to register each table in Base.metadata."""

from app.db.models.animal import Animal, MediaAsset, ModelResult
from app.db.models.campaign import Campaign, CampaignRevision, Evidence, ProgressUpdate
from app.db.models.donor import Donor, DonorFollow
from app.db.models.limits import RateLimitCount
from app.db.models.login import LoginSession, Moderator
from app.db.models.money import DonationSimulation, SponsorPreference
from app.db.models.operations import AuditEvent, DecisionReason, WorkflowRun
from app.db.models.report import CampaignReport
from app.db.models.shelter import Member, Shelter
from app.db.models.team import TeamMember
from app.db.models.visit import VisitEvent

__all__ = [
    "Animal",
    "AuditEvent",
    "Campaign",
    "CampaignReport",
    "CampaignRevision",
    "DecisionReason",
    "DonationSimulation",
    "Donor",
    "DonorFollow",
    "Evidence",
    "MediaAsset",
    "LoginSession",
    "Member",
    "ModelResult",
    "Moderator",
    "ProgressUpdate",
    "RateLimitCount",
    "Shelter",
    "SponsorPreference",
    "TeamMember",
    "VisitEvent",
    "WorkflowRun",
]
