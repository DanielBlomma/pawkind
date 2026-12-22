"""B-33 criterion 1 (final test): the B-23 photo upload above its rate limit gets 429.

docs/abuse-controls.md: the plan that comes to main second adds the limit to the photo upload.
The photo limits are "photo_upload" (per address) and "photo_upload_member" (per member).
"""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app.db.models import MediaAsset
from tests.api.limits import refused, set_limit
from tests.api.photos import image_bytes, upload
from tests.api.shelter_campaigns import member


def stored(engine: Engine, media: Path) -> tuple[int | None, int]:
    """The count of photo records and of photo files."""
    with Session(engine) as session:
        records = session.scalar(select(func.count()).select_from(MediaAsset))
    files = sum(1 for item in media.rglob("*") if item.is_file()) if media.exists() else 0
    return records, files


@pytest.mark.parametrize("name", ["photo_upload", "photo_upload_member"])
def test_a_photo_upload_above_the_limit_gets_429_and_stores_nothing(
    client: TestClient, engine: Engine, media: Path, monkeypatch: pytest.MonkeyPatch, name: str
) -> None:
    set_limit(monkeypatch, name, 2, seconds=3600)
    staff = member(client, engine)
    assert [upload(staff, image_bytes("JPEG")).status_code for _ in range(2)] == [201, 201]
    before = stored(engine, media)

    response = upload(staff, image_bytes("JPEG"))
    assert refused(response, longer_than=3500, at_most=3600), response.status_code
    assert stored(engine, media) == before
