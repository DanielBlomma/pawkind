"""SR-12: two uploads at the same time for the last free photo place give one 201 and one 409.

The first upload stops in the storage save, before its commit. The second upload must wait for
the lock of the campaign row, and then it sees the photo of the first upload.
"""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.photos import queries
from tests.api.photos import image_bytes, upload
from tests.api.test_rate_limit_photo import stored
from tests.api.test_shelter_page_race import PausedStorage, member, paused, storage

__all__ = ["storage"]  # The fixture of the paused storage.


def test_two_uploads_for_the_last_place_give_one_201_and_one_409(
    client: TestClient,
    engine: Engine,
    media: Path,
    storage: PausedStorage,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(queries, "MAX_CAMPAIGN_PHOTOS", 1)
    one, two = member(client, engine, "one"), member(client, engine, "two")
    records = stored(engine, media)[0] or 0
    first = paused(storage, "save", lambda: upload(one, image_bytes("JPEG")))

    second = ThreadPoolExecutor(1).submit(lambda: upload(two, image_bytes("JPEG")))
    with pytest.raises(TimeoutError):
        second.result(timeout=0.5)  # The second upload waits for the lock of the first.
    storage.go.set()

    assert first.result(10).status_code == 201
    response = second.result(10)
    assert (response.status_code, response.json()) == (409, {"detail": "Too many photos"})
    assert stored(engine, media) == (records + 1, 1)
