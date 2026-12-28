"""B-156 criterion 4: the approval of a campaign in review with a stored evidence file makes the
need verified. Nothing else does.
"""

from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, update
from sqlalchemy.orm import Session

from app.db.models import Campaign
from app.main import app
from app.photos.storage import Storage, get_storage, storage_opener
from tests.api.evidence import moderation, pdf_bytes, put, row, send, stored_file
from tests.api.moderation import REASON, moderator_of, report, state
from tests.api.shelter_campaigns import create, end_translation, member
from tests.api.test_contract import assert_agrees_with_the_schema

NOTE = {
    "en": "The PawKind moderator approved this campaign.",
    "ms": "Moderator PawKind telah meluluskan kempen ini.",
}
SOURCE = {
    "en": "The shelter gave an evidence file, and the PawKind moderator approved the campaign.",
    "ms": "Pusat perlindungan memberi fail bukti, dan moderator PawKind meluluskan kempen ini.",
}


def in_review(client: TestClient, engine: Engine, with_file: bool) -> str:
    """The id of a new editor campaign in review."""
    staff = member(client, engine)
    campaign: str = create(staff)["id"]
    if with_file:
        assert put(staff, campaign, pdf_bytes()).status_code == 204
    send(staff, campaign)
    end_translation(engine, campaign)
    return campaign


def approve(moderator: TestClient, campaign: str) -> None:
    url = f"/moderation/campaigns/{campaign}/approve"
    assert moderator.post(url, json={"cause": "medical"}).status_code == 204


def need(client: TestClient, campaign: str) -> tuple[bool, bool, Any]:
    """verified of the list, then verified and the source text of the campaign page."""
    page = client.get(f"/campaigns/{campaign}")
    assert_agrees_with_the_schema("/campaigns/{campaign_id}", page)
    listed = {card["id"]: card["verified"] for card in client.get("/campaigns").json()}
    return listed[campaign], page.json()["verified"], page.json()["verification"]


def set_source(engine: Engine, campaign: str, source: dict[str, str] | None) -> None:
    with Session(engine) as session, session.begin():
        change = update(Campaign).where(Campaign.slug == campaign)
        session.execute(change.values(verification=source))


def test_a_stored_file_makes_the_need_verified(client: TestClient, engine: Engine) -> None:
    campaign = in_review(client, engine, with_file=True)
    approve(moderator_of(client, engine), campaign)
    assert need(client, campaign) == (True, True, SOURCE)


def test_without_a_file_the_need_is_not_verified(client: TestClient, engine: Engine) -> None:
    campaign = in_review(client, engine, with_file=False)
    approve(moderator_of(client, engine), campaign)
    assert need(client, campaign) == (False, False, NOTE)


def test_a_lost_file_does_not_make_the_need_verified(
    client: TestClient, engine: Engine, media: Path
) -> None:
    campaign = in_review(client, engine, with_file=True)
    media.joinpath(row(engine, campaign)[2] or "").unlink()
    approve(moderator_of(client, engine), campaign)
    assert need(client, campaign) == (False, False, NOTE)


def test_a_campaign_keeps_its_own_source(client: TestClient, engine: Engine) -> None:
    campaign = in_review(client, engine, with_file=True)
    own = {"en": "A vet clinic", "ms": "Klinik haiwan"}
    set_source(engine, campaign, own)
    approve(moderator_of(client, engine), campaign)
    assert need(client, campaign) == (True, True, own)


def test_the_approval_of_a_reported_campaign_does_not_change_the_need(
    client: TestClient, engine: Engine
) -> None:
    campaign, moderator = in_review(client, engine, with_file=True), moderator_of(client, engine)
    approve(moderator, campaign)
    set_source(engine, campaign, None)  # As a campaign that was public before B-156.
    assert report(client, campaign) == 204
    approve(moderator, campaign)
    assert need(client, campaign) == (False, False, NOTE)


def test_a_seed_campaign_with_a_source_keeps_it_after_a_report(
    client: TestClient, engine: Engine
) -> None:
    before = need(client, "milo-vaccines")
    stored_file(engine, client, "milo-vaccines")
    assert report(client, "milo-vaccines") == 204
    approve(moderator_of(client, engine), "milo-vaccines")
    assert need(client, "milo-vaccines") == before


def test_only_the_first_record_counts(client: TestClient, engine: Engine) -> None:
    """As the read endpoint: a file on a second record is not the file of the campaign."""
    campaign = in_review(client, engine, with_file=False)
    stored_file(engine, client, campaign)
    moderator = moderator_of(client, engine)
    assert moderator.get(moderation(campaign)).status_code == 404
    approve(moderator, campaign)
    assert need(client, campaign) == (False, False, NOTE)


def no_storage() -> Storage:
    raise RuntimeError("The storage does not start")


@pytest.mark.parametrize("action", ["approve", "reject"])
def test_a_decision_about_a_report_does_not_open_the_storage(
    client: TestClient, engine: Engine, action: str
) -> None:
    app.dependency_overrides[storage_opener] = lambda: no_storage
    app.dependency_overrides[get_storage] = no_storage
    assert report(client, "milo-vaccines") == 204
    body = {"cause": "medical"} if action == "approve" else {"reason": REASON}
    url = f"/moderation/campaigns/milo-vaccines/{action}"
    assert moderator_of(client, engine).post(url, json=body).status_code == 204
    assert state(engine)["open"] == 0
