"""The database work of the provenance of one campaign (B-32), oldest first."""

from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session

from app.db.models import AuditEvent, Campaign, CampaignRevision, ProgressUpdate, WorkflowRun
from app.provenance.schemas import Approver, ProvenanceEntry
from app.shelter_campaigns import draft_contract as contract

# The approval actions of AuditEvent and their (type, status) in the answer.
APPROVALS = {
    "campaign.publish": ("revision_approval", "approved"),
    "update.approve": ("update_approval", "approved"),
    "campaign.approve": ("moderator_decision", "approved"),
    "campaign.reject": ("moderator_decision", "rejected"),
}


def model_of(job: WorkflowRun) -> str | None:
    """Only the model name of the draft record. Nothing else of the job data."""
    draft = job.data.get("draft")
    model = draft.get("model") if isinstance(draft, dict) else None
    return model if isinstance(model, str) else None


def runs(session: Session, campaign: Campaign) -> list[ProvenanceEntry]:
    key = contract.idempotency_key(campaign.id)
    query = select(WorkflowRun).where(
        WorkflowRun.shelter_id == campaign.shelter_id, WorkflowRun.idempotency_key == key
    )
    return [
        ProvenanceEntry.model_validate(
            {
                "type": "ai_draft",
                "status": job.state,
                "model_version": model_of(job),
                "at": job.created_at,
                "approved_by": None,
            }
        )
        for job in session.scalars(query)
    ]


def approver(event: AuditEvent) -> Approver:
    if event.actor_member_id is not None:
        return Approver(role="member", id=event.actor_member_id)
    assert event.actor_moderator_id is not None
    return Approver(role="moderator", id=event.actor_moderator_id)


def approvals(session: Session, campaign: Campaign) -> list[ProvenanceEntry]:
    revisions = select(CampaignRevision.id).where(CampaignRevision.campaign_id == campaign.id)
    updates = select(ProgressUpdate.id).where(ProgressUpdate.campaign_id == campaign.id)
    target = AuditEvent.target_id
    query = select(AuditEvent).where(
        AuditEvent.shelter_id == campaign.shelter_id,
        or_(
            and_(AuditEvent.action == "campaign.publish", target.in_(revisions)),
            and_(AuditEvent.action == "update.approve", target.in_(updates)),
            and_(
                AuditEvent.action.in_(("campaign.approve", "campaign.reject")),
                target == campaign.id,
            ),
        ),
    )
    return [
        ProvenanceEntry.model_validate(
            {
                "type": APPROVALS[e.action][0],
                "status": APPROVALS[e.action][1],
                "model_version": None,
                "at": e.created_at,
                "approved_by": approver(e),
            }
        )
        for e in session.scalars(query)
    ]


def provenance(session: Session, campaign: Campaign) -> list[ProvenanceEntry]:
    """The workflow runs and the approvals of the campaign, in time order."""
    entries = runs(session, campaign) + approvals(session, campaign)
    return sorted(entries, key=lambda entry: entry.at)
