"""B-22 criterion 2: each edit and each publish makes an AuditEvent with the member, the time and
the revision. Each save of a draft is a new CampaignRevision (#2715).
"""

from datetime import UTC, datetime

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import AuditEvent, CampaignRevision, Member
from tests.api.shelter_campaigns import PARTS, add_photo, create, edit, member, path, publish


def events(engine: Engine) -> list[tuple[str, str, int, datetime]]:
    """(action, email of the member, revision number, time) of each event of a revision."""
    query = (
        select(AuditEvent.action, Member.email, CampaignRevision.number, AuditEvent.created_at)
        .join(Member, AuditEvent.actor_member_id == Member.id)
        .join(CampaignRevision, AuditEvent.target_id == CampaignRevision.id)
        .where(AuditEvent.target_type == "campaign_revision")
        .order_by(AuditEvent.created_at, CampaignRevision.number)
    )
    with Session(engine) as session:
        return [tuple(row) for row in session.execute(query)]  # type: ignore[misc]


def test_each_edit_and_publish_has_an_audit_event(client: TestClient, engine: Engine) -> None:
    start = datetime.now(UTC)
    staff = member(client, engine)
    campaign = create(staff)["id"]
    assert edit(staff, campaign).status_code == 201
    second = edit(staff, campaign).json()
    add_photo(staff, campaign)
    published = publish(staff, campaign, 3)

    assert second["revision"] == {**second["revision"], "number": 3, "parts": PARTS}
    assert published.status_code == 200
    assert published.json()["status"] == "in_review"
    email = "staff@selangor-stray-care.example"
    found = events(engine)
    actions = [(action, mail, number) for action, mail, number, _ in found]
    assert actions == [
        ("campaign.create", email, 1),
        ("campaign.edit", email, 2),
        ("campaign.edit", email, 3),
        ("campaign.publish", email, 3),
    ]
    assert all(start <= time <= datetime.now(UTC) for *_, time in found)


def test_the_api_keeps_each_revision_and_gives_the_newest(
    client: TestClient, engine: Engine
) -> None:
    staff = member(client, engine)
    first = create(staff)
    edit(staff, first["id"])

    one = staff.get(path(first["id"])).json()
    assert one["revision"]["number"] == 2
    assert one["revision"]["parts"] == PARTS
    assert one["facts"] == first["facts"]
    listed = staff.get("/shelters/selangor-stray-care/campaigns").json()
    assert listed == [one]
    with Session(engine) as session:
        contents = session.scalars(select(CampaignRevision.content).order_by("number"))
        assert [c["parts"] for c in contents] == [first["revision"]["parts"], PARTS]
