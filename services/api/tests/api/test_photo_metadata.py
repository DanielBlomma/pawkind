"""B-23 criterion 2: the stored image has no EXIF metadata, and its path is per shelter."""

import io
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from app.db.models import Campaign, MediaAsset
from tests.api.photos import CAMPAIGN, FAKE, SHELTER, image_bytes, own, upload
from tests.api.shelter_campaigns import member

TYPES = {"JPEG": ("image/jpeg", "jpg"), "PNG": ("image/png", "png"), "WEBP": ("image/webp", "webp")}


def stored(engine: Engine, media: Path, photo_id: str) -> tuple[MediaAsset, Campaign, bytes]:
    with Session(engine) as session:
        photo = session.get_one(MediaAsset, photo_id)
        campaign = session.scalars(select(Campaign).where(Campaign.slug == CAMPAIGN)).one()
    return photo, campaign, (media / photo.uri).read_bytes()


@pytest.mark.parametrize("form", sorted(TYPES))
def test_the_stored_photo_has_no_metadata(
    client: TestClient, engine: Engine, media: Path, form: str
) -> None:
    original = image_bytes(form)
    assert FAKE in original and Image.open(io.BytesIO(original)).getexif()
    staff = member(client, engine)
    response = upload(staff, original)
    assert response.status_code == 201, response.text
    content_type, extension = TYPES[form]
    assert response.json()["content_type"] == content_type
    photo, campaign, data = stored(engine, media, response.json()["id"])
    key = f"shelters/{campaign.shelter_id}/campaigns/{campaign.id}/{photo.id}.{extension}"
    assert (photo.uri, photo.content_type) == (key, content_type)
    assert photo.shelter_id == campaign.shelter_id
    assert FAKE not in data and b"Exif" not in data and b"GPS" not in data
    image = Image.open(io.BytesIO(data))
    assert (image.format, image.size) == (form, (32, 24))
    assert not image.getexif() and not {"exif", "icc_profile", "xmp", "Comment"} & set(image.info)
    read = staff.get(own(end=f"/{photo.id}"))
    assert (read.status_code, read.content) == (200, data)
    assert read.headers["content-type"] == content_type


def test_the_real_content_decides_the_type(client: TestClient, engine: Engine, media: Path) -> None:
    """A PNG with a JPEG name and a JPEG Content-Type is stored as a PNG."""
    response = upload(member(client, engine), image_bytes("PNG"), name="cat.jpg")
    assert response.status_code == 201, response.text
    photo, _, data = stored(engine, media, response.json()["id"])
    assert photo.content_type == "image/png" and photo.uri.endswith(".png")
    assert Image.open(io.BytesIO(data)).format == "PNG"
    assert SHELTER in own()
