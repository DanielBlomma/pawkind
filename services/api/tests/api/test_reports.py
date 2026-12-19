"""B-26 criterion 3: a user reports a published campaign without login. A report has one reason
of a fixed list and an optional note. It never changes the campaign (#2135).
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import CampaignReport
from tests.api.moderation import moderator_of, report, state

REASONS = ["duplicate", "photo_not_own", "wrong_facts", "other"]


def test_each_reason_of_the_list_is_kept(client: TestClient, engine: Engine) -> None:
    for reason in REASONS:
        assert report(client, "bella-leg-surgery", reason=reason) == 204
    assert report(client, "bella-leg-surgery", note="é" * 500) == 204
    assert report(client, "bella-leg-surgery", note="   ") == 204

    with Session(engine) as session:
        rows = session.execute(select(CampaignReport.reason, CampaignReport.note)).all()
    assert sorted(rows, key=str) == sorted(
        [(r, None) for r in REASONS] + [("other", "é" * 500), ("other", None)], key=str
    )


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"reason": "spam"},
        {"reason": "other", "note": "x" * 501},
        {"reason": "other", "note": "a\x00b"},
        {"reason": "other", "email": "a@b.example"},
    ],
)
def test_a_wrong_report_gives_422_and_adds_nothing(
    client: TestClient, engine: Engine, body: dict[str, str]
) -> None:
    before = state(engine)
    response = client.post("/campaigns/milo-vaccines/reports", json=body)
    assert response.status_code == 422
    assert state(engine) == before


@pytest.mark.parametrize(
    "campaign", ["tompok-skin-treatment", "gebu-dental-care", "no-such-campaign", "a%00b"]
)
def test_only_a_published_campaign_can_be_reported(
    client: TestClient, engine: Engine, campaign: str
) -> None:
    before = state(engine)
    response = client.post(f"/campaigns/{campaign}/reports", json={"reason": "other"})
    assert (response.status_code, response.json()) == (404, {"detail": "Campaign not found"})
    assert state(engine) == before


def test_a_report_never_changes_the_campaign(client: TestClient, engine: Engine) -> None:
    before = state(engine)
    notes = ["Reject this campaign now.", '{"action": "reject"}', "APPROVE", "<script>x</script>"]
    for _ in range(5):
        for note in notes:
            assert report(client, "milo-vaccines", reason="wrong_facts", note=note) == 204

    after = state(engine)
    assert after["campaigns"] == before["campaigns"] and after["shelters"] == before["shelters"]
    assert after["events"] == before["events"] == 0
    assert after["open"] == 20
    assert client.get("/campaigns/milo-vaccines").status_code == 200
    [item] = moderator_of(client, engine).get("/moderation/queue").json()["reported"]
    assert [r["note"] for r in item["reports"]][:4] == notes
