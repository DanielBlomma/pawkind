"""B-156 T2: the draft page asks if the API has the evidence file."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.photos.storage import LocalStorage
from tests.api.evidence import answer, own, pdf_bytes, put
from tests.api.isolation_photos import files
from tests.api.shelter_campaigns import create, member

SAVED = (200, {"saved": True})
NOT_SAVED = (200, {"saved": False})


def test_the_status_agrees_with_the_storage(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    """It never reads the file, and no cache keeps the answer."""
    staff = member(client, engine)
    campaign = create(staff)["id"]
    status = f"{own(campaign)}/status"
    assert answer(staff.get(status)) == NOT_SAVED
    assert put(staff, campaign, pdf_bytes()).status_code == 204

    def no_read(self: LocalStorage, key: str) -> bytes:
        raise AssertionError("The status read the file")

    monkeypatch.setattr(LocalStorage, "read", no_read)
    got = staff.get(status)
    assert answer(got) == SAVED
    assert got.headers["cache-control"] == "private, no-store"
    files(client)[0].unlink()
    assert answer(staff.get(status)) == NOT_SAVED


def test_an_unknown_campaign_has_no_status(client: TestClient, engine: Engine) -> None:
    got = member(client, engine).get(f"{own('nobody')}/status")
    assert answer(got) == (404, {"detail": "Campaign not found"})
