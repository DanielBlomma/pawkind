"""B-33: a photo upload above its rate limit gets 429 before the API decodes the image."""

from typing import BinaryIO

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine

from app.photos.clean import cleaned
from tests.api.limits import refused, set_limit
from tests.api.photos import image_bytes, upload
from tests.api.shelter_campaigns import member


def test_a_refused_upload_does_not_decode_the_image(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "photo_upload_member", 1, seconds=3600)
    calls: list[int] = []

    def counted(file: BinaryIO) -> tuple[bytes, str, str]:
        calls.append(1)
        return cleaned(file)

    monkeypatch.setattr("app.photos.routes.cleaned", counted)
    staff = member(client, engine)
    assert upload(staff, image_bytes("JPEG")).status_code == 201
    assert refused(upload(staff, image_bytes("JPEG")), longer_than=3500, at_most=3600)
    assert len(calls) == 1
