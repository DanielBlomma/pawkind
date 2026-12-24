"""B-144: POST /species/suggestion refuses a bad file and too many requests, and keeps nothing.

The file limits and types are those of the photo upload (B-23); the rate limit is B-33.
"""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, func, select
from sqlalchemy.orm import Session

from app import rate_limit, species
from app.db.base import Base
from app.photos.clean import MAX_PHOTO_BYTES
from app.species import Suggestion
from tests.api.limits import WEB_SERVER, from_web, refused, set_limit
from tests.api.photos import image_bytes, png_header
from tests.api.test_photo_errors import NOT_AN_IMAGE, TOO_LARGE, TOO_MANY_PIXELS, WRONG_TYPE
from tests.api.test_species_suggestion import ask, fake

CAT = Suggestion("cat", 0.95)
BAD_FILES = {
    "more than 5 MB": (image_bytes("PNG") + b"\x00" * MAX_PHOTO_BYTES, TOO_LARGE),
    "49 million pixels": (png_header(7000, 7000), TOO_MANY_PIXELS),
    "a GIF": (image_bytes("GIF", mode="P"), WRONG_TYPE),
    "a BMP": (image_bytes("BMP"), WRONG_TYPE),
    "text": (b"This is not a photo.", NOT_AN_IMAGE),
}


def counts(engine: Engine) -> dict[str, int | None]:
    """The rows of each table, except the rate limit counts."""
    with Session(engine) as session:
        return {
            table.name: session.scalar(select(func.count()).select_from(table))
            for table in Base.metadata.sorted_tables
            if table.name != "rate_limit_counts"
        }


@pytest.mark.parametrize("case", sorted(BAD_FILES))
def test_a_bad_file_gets_the_answer_of_the_photo_upload(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, case: str
) -> None:
    found = fake(monkeypatch, CAT)
    data, expected = BAD_FILES[case]
    response = ask(client, data)
    assert (response.status_code, response.json()) == expected
    found.assert_not_called()


def test_a_file_at_the_limit_of_5_mb_is_read(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    fake(monkeypatch, CAT)
    data = image_bytes("JPEG")
    response = ask(client, data + b"\x00" * (MAX_PHOTO_BYTES - len(data)))
    assert response.json()["suggestion"]["species"] == "cat"


def test_too_many_requests_get_429_before_the_photo_is_read(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "species_suggestion", 2)
    found = fake(monkeypatch, CAT)
    data = image_bytes("JPEG")
    assert [ask(client, data).status_code for _ in range(2)] == [200, 200]
    assert refused(ask(client, data))
    assert found.call_count == 2


def test_a_request_with_no_file_gets_422_and_adds_no_count(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    set_limit(monkeypatch, "species_suggestion", 1)
    fake(monkeypatch, CAT)
    response = client.post("/species/suggestion")
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], list)
    assert ask(client, image_bytes("JPEG")).status_code == 200


def test_the_openapi_422_has_a_text_or_a_list_of_request_errors(client: TestClient) -> None:
    answers = client.get("/openapi.json").json()["paths"]["/species/suggestion"]["post"]
    schema = answers["responses"]["422"]["content"]["application/json"]["schema"]
    assert schema == {"$ref": "#/components/schemas/PhotoInvalidOut"}
    detail = client.get("/openapi.json").json()["components"]["schemas"]["PhotoInvalidOut"]
    kinds = [option["type"] for option in detail["properties"]["detail"]["anyOf"]]
    assert kinds == ["string", "array"]


def test_the_real_limit_is_60_in_one_hour() -> None:
    assert rate_limit.LIMITS["species_suggestion"] == rate_limit.Limit(60, 60 * 60)


def test_each_browser_of_the_web_server_has_its_own_count(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("WEB_SERVER_PROOF", WEB_SERVER)
    set_limit(monkeypatch, "species_suggestion", 1)
    fake(monkeypatch, CAT)
    data = image_bytes("JPEG")
    assert ask(client, data, from_web("203.0.113.7")).status_code == 200
    assert refused(ask(client, data, from_web("203.0.113.7")))
    assert ask(client, data, from_web("203.0.113.8")).status_code == 200


def test_no_login_is_needed_and_nothing_is_kept(
    client: TestClient, engine: Engine, media: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(species, "MODEL", None)
    before = counts(engine)
    for data in (image_bytes("JPEG"), image_bytes("PNG"), image_bytes("WEBP")):
        assert ask(client, data).status_code == 200
    assert counts(engine) == before
    assert not media.exists()
