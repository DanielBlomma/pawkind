"""B-180: the first photo of a new campaign. A retry after a lost answer keeps one photo."""

from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import Campaign
from tests.api.photos import image_bytes
from tests.api.shelter_campaigns import FACTS, SHELTER, create, member, path

A, B = "a" * 64, "b" * 64


def upload(staff: TestClient, campaign: str, form: str = "PNG", **data: str) -> Any:
    files = {"file": ("photo", image_bytes(form), f"image/{form.lower()}")}
    return staff.post(path(campaign, end="/photos"), files=files, data=data)


def hash_of(engine: Engine, campaign: str) -> str | None:
    with Session(engine) as session:
        return session.scalar(select(Campaign.photo_sha256).where(Campaign.slug == campaign))


def files_in(media: Path) -> dict[Path, bytes]:
    """The path and the content of each stored file."""
    return {file: file.read_bytes() for file in media.rglob("*") if file.is_file()}


@pytest.mark.parametrize("sent", [{"photo_sha256": A}, {"photo_sha256": B}, {}])
def test_a_second_first_photo_gives_the_stored_photo_and_changes_nothing(
    client: TestClient, engine: Engine, media: Path, sent: dict[str, str]
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    first = upload(staff, campaign, first="true", photo_sha256=A)
    files = files_in(media)
    again = upload(staff, campaign, "JPEG", first="true", **sent)
    assert (first.status_code, again.status_code) == (201, 201)
    assert again.json() == first.json()
    assert staff.get(path(campaign, end="/photos")).json() == [first.json()]
    assert (hash_of(engine, campaign), len(files), files_in(media)) == (A, 1, files)


def test_the_first_photo_without_a_hash_removes_the_hash_of_a_refused_file(
    client: TestClient, engine: Engine
) -> None:
    staff = member(client, engine)
    body = {"locale": "en", "facts": FACTS, "photo_sha256": A}
    campaign = staff.post(f"/shelters/{SHELTER}/campaigns", json=body).json()["id"]
    assert hash_of(engine, campaign) == A
    assert upload(staff, campaign, first="true").status_code == 201
    assert hash_of(engine, campaign) is None


def test_one_more_photo_does_not_change_the_hash_of_the_first(
    client: TestClient, engine: Engine
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    upload(staff, campaign, first="true", photo_sha256=A)
    assert upload(staff, campaign, photo_sha256=B).status_code == 201
    assert len(staff.get(path(campaign, end="/photos")).json()) == 2
    assert hash_of(engine, campaign) == A


def test_a_bad_hash_stores_nothing(client: TestClient, engine: Engine, media: Path) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    assert upload(staff, campaign, first="true", photo_sha256="no-hash").status_code == 422
    assert (hash_of(engine, campaign), files_in(media)) == (None, {})


def test_a_first_photo_at_the_maximum_gives_the_first_stored_photo_and_stores_nothing(
    client: TestClient, engine: Engine, media: Path
) -> None:
    staff = member(client, engine)
    campaign = create(staff)["id"]
    first = upload(staff, campaign, "JPEG", first="true", photo_sha256=A)
    assert [upload(staff, campaign).status_code for _ in range(9)] == [201] * 9
    photos = staff.get(path(campaign, end="/photos")).json()
    assert (len(photos), photos[0]) == (10, first.json())
    files = files_in(media)
    assert upload(staff, campaign).status_code == 409  # The campaign is at the maximum.
    assert (len(files), files_in(media)) == (10, files)

    again = upload(staff, campaign, first="true", photo_sha256=B)
    assert (again.status_code, again.json()) == (201, first.json())
    assert staff.get(path(campaign, end="/photos")).json() == photos
    assert (hash_of(engine, campaign), files_in(media)) == (A, files)
