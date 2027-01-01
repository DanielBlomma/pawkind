"""B-236: the command of the daily purge deletes only the visit events older than 30 days.

Each other table has a row that is older than 30 days, and the command changes none of them.
"""

import os
import subprocess
import sys
import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

from sqlalchemy import URL, Connection, Engine, MetaData, select, update
from sqlalchemy.orm import Session

from app.db.base import Base
from app.db.models import (
    AuditEvent,
    Campaign,
    CampaignReport,
    CampaignRevision,
    DecisionReason,
    Donor,
    DonorFollow,
    Evidence,
    LoginSession,
    MediaAsset,
    Member,
    ModelResult,
    Moderator,
    RateLimitCount,
    SponsorPreference,
    VisitEvent,
    WorkflowRun,
)
from app.seed import seed
from tests.conftest import API_DIR

# The name of each event, and its age. One minute is more than the time of the test.
LIMIT = timedelta(days=30)
OLD = {"60-days": timedelta(days=60), "past-the-limit": LIMIT + timedelta(minutes=1)}
NEW = {"before-the-limit": LIMIT - timedelta(minutes=1), "now": timedelta()}


def add_other_rows(session: Session, old: datetime) -> None:
    """The demo fixtures, and one row in each table that the fixtures do not fill."""
    seed(session)
    campaign = session.scalars(select(Campaign)).first()
    photo = session.scalars(select(MediaAsset)).first()
    assert campaign and photo
    shelter = campaign.shelter_id
    audit = AuditEvent(shelter_id=shelter, action="approve", target_type="campaign")
    donor = Donor(email="donor@example.com", password_hash="x")
    session.add_all([audit, donor])
    session.flush()
    session.add_all(
        [
            DecisionReason(audit_event_id=audit.id, reason="test"),
            DonorFollow(donor_id=donor.id, campaign_id=campaign.id),
            LoginSession(donor_id=donor.id, token_hash="0" * 64, expires_at=old),
            Member(shelter_id=shelter, email="m@example.com", role="admin", password_hash="x"),
            Moderator(email="moderator@example.com", password_hash="x"),
            RateLimitCount(bucket="0" * 64, hits=1, expires_at=old),
            SponsorPreference(amount=Decimal(100), campaign_ids=[campaign.id]),
            CampaignReport(shelter_id=shelter, campaign_id=campaign.id, reason="other"),
            CampaignRevision(shelter_id=shelter, campaign_id=campaign.id, number=1, content={}),
            Evidence(
                shelter_id=shelter, campaign_id=campaign.id, uri="e", content_type="image/png"
            ),
            ModelResult(
                shelter_id=shelter,
                media_asset_id=photo.id,
                model_name="m",
                model_version="1",
                output={},
            ),
            WorkflowRun(
                shelter_id=shelter,
                kind="draft",
                state="done",
                idempotency_key="k",
                max_attempts=1,
                deadline_at=old,
            ),
        ]
    )
    session.flush()
    for table in Base.metadata.sorted_tables:
        if "created_at" in table.columns:
            session.execute(update(table).values(created_at=old))


def add_events(session: Session, now: datetime) -> None:
    for campaign, age in (OLD | NEW).items():
        session.add(
            VisitEvent(
                session_id=uuid.uuid4(),
                kind="click",
                campaign=campaign,
                ua_class="browser",
                created_at=now - age,
            )
        )


def all_rows(connection: Connection) -> dict[str, list[str]]:
    """Each row of each table of the database, also of the tables with no model."""
    tables = MetaData()
    tables.reflect(connection)
    return {
        name: sorted(str(dict(row)) for row in connection.execute(select(table)).mappings())
        for name, table in tables.tables.items()
    }


def test_the_purge_command_deletes_only_the_old_visit_events(
    migrated_db: URL, engine: Engine
) -> None:
    now = datetime.now(UTC)
    with Session(engine) as session, session.begin():
        add_other_rows(session, now - timedelta(days=60))
        add_events(session, now)
    with engine.connect() as connection:
        before = all_rows(connection)
    assert [name for name, rows in before.items() if not rows] == [], "add a row to each table"

    done = subprocess.run(
        [sys.executable, "-m", "app.events.purge"],
        cwd=API_DIR,
        env={**os.environ, "DATABASE_URL": migrated_db.render_as_string(False)},
        check=True,
        capture_output=True,
        text=True,
    )

    assert done.stdout == "Deleted 2 visit events older than 30 days.\n"
    with engine.connect() as connection:
        after = all_rows(connection)
    events = before.pop("visit_events")
    assert after.pop("visit_events") == [row for row in events if any(f"'{n}'" in row for n in NEW)]
    assert after == before
