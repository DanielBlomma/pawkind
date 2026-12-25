"""B-180: the first photo of a new campaign has a key, so a retry keeps one photo."""

from pathlib import Path
from typing import Any
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import Campaign
from tests.api.photos import image_bytes
from tests.api.shelter_campaigns import create, member, path

A, B = "a" * 64, "b" * 64


def upload(staff: TestClient, campaign: str, key: str, sha256: str, form: str = "PNG") -> Any:
    files = {"file": ("photo", image_bytes(form), f"image/{form.lower()}")}
    data = {"key": key, "photo_sha256": sha256}
    return staff.post(path(campaign, end="/photos"), files=files, data=data)


def hash_of(engine: Engine, campaign: str) -> str | None:
    with Session(engine) as session:
        return session.scalar(select(Campaign.photo_sha256).where(Campaign.slug == campaign))


def files_in(media: Path) -> int:
    return len([file for file in media.rglob("*") if file.is_file()])


def test_a_retry_gives_the_stored_photo(client: TestClient, engine: Engine, media: Path) -> None:
    staff = member(client, engine)
    campaign, key = create(staff)["id"], str(uuid4())
    first, again = [upload(staff, campaign, key, A) for _ in range(2)]
    assert (first.status_code, again.status_code) == (201, 201)
    assert first.json() == again.json()
    assert staff.get(path(campaign, end="/photos")).json() == [first.json()]
    assert (hash_of(engine, campaign), files_in(media)) == (A, 1)


def test_another_file_with_the_key_replaces_the_photo_and_the_hash(
    client: TestClient, engine: Engine, media: Path
) -> None:
    staff = member(client, engine)
    campaign, key = create(staff)["id"], str(uuid4())
    upload(staff, campaign, key, A)
    second = upload(staff, campaign, key, B, "JPEG")
    assert second.json()["content_type"] == "image/jpeg"
    assert staff.get(path(campaign, end="/photos")).json() == [second.json()]
    assert (hash_of(engine, campaign), files_in(media)) == (B, 1)


def test_a_key_of_another_campaign_and_a_bad_hash_change_nothing(
    client: TestClient, engine: Engine, media: Path
) -> None:
    staff = member(client, engine)
    one, two, key = create(staff)["id"], create(staff)["id"], str(uuid4())
    assert upload(staff, one, key, A).status_code == 201
    assert upload(staff, two, key, B).status_code == 409
    assert upload(staff, two, str(uuid4()), "no-hash").status_code == 422
    assert staff.get(path(two, end="/photos")).json() == []
    assert (hash_of(engine, one), hash_of(engine, two), files_in(media)) == (A, None, 1)
