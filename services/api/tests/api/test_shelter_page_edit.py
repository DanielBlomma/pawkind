"""B-75 criterion 3: a member reads the page of its shelter, and changes the about text and the
shelter photo. Only a member of an approved shelter changes it.
"""

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine

from tests.api.donors import donor_of
from tests.api.isolation_photos import files
from tests.api.login import client_of
from tests.api.pages import SHELTER, added, page, set_status, upload
from tests.api.photos import fake_exif, mpo_bytes, png_header
from tests.api.signup import new_shelter

LOGIN = (401, {"detail": "Login required"})
NO_ACCESS = (403, {"detail": "No access to this shelter"})


def result(response: object) -> tuple[int, object]:
    return response.status_code, response.json()  # type: ignore[attr-defined]


def test_a_member_sets_and_removes_the_about_text(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)
    text = "  " + "a" * 1000 + "  "

    assert result(member.put(page(end="/about"), json={"about": text, "locale": "en"})) == (
        200,
        {"about": "a" * 1000, "about_locale": "en"},
    )
    assert client.get(f"/shelter-pages/{SHELTER}").json()["about"] == "a" * 1000
    empty = {"about": " ", "locale": "en"}
    assert result(member.put(page(end="/about"), json=empty)) == (
        200,
        {"about": None, "about_locale": None},
    )
    assert client.get(f"/shelter-pages/{SHELTER}").json()["about"] is None


@pytest.mark.parametrize(
    "body",
    [
        {"about": "a" * 1001},
        {},
        {"about": None},
        {"about": "ok", "place": "johor"},
        {"about": "Hello\x00world"},
    ],
)
def test_a_wrong_about_text_gives_422_and_changes_nothing(
    client: TestClient, engine: Engine, body: dict[str, object]
) -> None:
    member = client_of(client, engine, SHELTER)
    before = client.get(f"/shelter-pages/{SHELTER}").json()

    assert member.put(page(end="/about"), json=body).status_code == 422
    assert client.get(f"/shelter-pages/{SHELTER}").json() == before


def test_a_new_shelter_photo_replaces_the_photo_and_the_file_of_before(
    client: TestClient, engine: Engine
) -> None:
    member = client_of(client, engine, SHELTER)
    first = upload(member, page(end="/photo"))
    assert first.status_code == 200
    assert first.json()["content_type"] == "image/jpeg"
    one = files(client)
    second = upload(member, page(end="/photo"), "WEBP").json()

    assert len(one) == 1 and files(client) != one and len(files(client)) == 1
    body = member.get(page()).json()
    assert body["photo"] == page(end=f"/photos/{second['id']}")
    assert member.get(page(end=f"/photos/{first.json()['id']}")).status_code == 404
    response = member.get(body["photo"])
    assert (response.status_code, response.headers["content-type"]) == (200, "image/webp")


@pytest.mark.parametrize("end", ["/photo", "/team/{person}/photo"])
def test_a_camera_jpeg_with_mpf_is_a_plain_jpeg_on_the_shelter_page(
    client: TestClient, engine: Engine, end: str
) -> None:
    member = client_of(client, engine, SHELTER)
    mpo = {"file": ("photo.jpg", mpo_bytes(fake_exif()), "image/jpeg")}

    response = member.put(page(end=end.format(person=added(member))), files=mpo)

    assert response.status_code == 200, response.text
    [path] = files(client)
    data = path.read_bytes()
    assert (Image.open(path).format, path.suffix) == ("JPEG", ".jpg")
    assert b"MPF" not in data and b"Exif" not in data


def test_the_shelter_photo_has_the_checks_of_a_campaign_photo(
    client: TestClient, engine: Engine, media: Path
) -> None:
    member = client_of(client, engine, SHELTER)
    wrong = {"file": ("photo.gif", b"GIF89a" + b"\x00" * 20, "image/gif")}
    big = {"file": ("photo.jpg", b"\xff" * (5 * 1024 * 1024 + 1), "image/jpeg")}
    bomb = {"file": ("photo.png", png_header(10_000, 10_000), "image/png")}

    assert member.put(page(end="/photo"), files=wrong).status_code == 422
    assert member.put(page(end="/photo"), files=big).status_code == 413
    assert member.put(page(end="/photo"), files=bomb).status_code == 413
    assert member.put(page(end="/photo")).status_code == 422
    assert not media.exists() or files(client) == []
    assert client.get(f"/shelter-pages/{SHELTER}").json()["photo"].startswith("/photos/")


def test_the_member_page_has_each_person_and_the_member_photo_paths(
    client: TestClient, engine: Engine
) -> None:
    member = client_of(client, engine, SHELTER)
    hidden = added(member, consent=False)
    photo = upload(member, page(end=f"/team/{hidden}/photo")).json()["photo"]

    body = member.get(page()).json()

    person = next(p for p in body["team"] if p["id"] == hidden)
    assert (person["consent"], person["demo"], person["photo"]) == (False, False, photo)
    assert photo.startswith(page(end="/photos/"))
    assert member.get(photo).status_code == 200
    assert body["photo"] == f"/photos/shelters/{SHELTER}.jpg"
    assert member.get(page(end="/photos/not-a-uuid")).status_code == 404


def test_the_member_page_needs_a_login_of_the_shelter(client: TestClient, engine: Engine) -> None:
    other = client_of(client, engine, "paws-haven-kl")
    moderator = client_of(client, engine, None)
    donor = donor_of(client)

    for shelter in (SHELTER, "paws-haven-kl", "no-such-shelter"):
        for end in ("", "/photos/00000000-0000-0000-0000-000000000000"):
            assert result(client.get(page(shelter, end))) == LOGIN, shelter
            assert result(moderator.get(page(shelter, end))) == NO_ACCESS
            assert result(donor.get(page(shelter, end))) == NO_ACCESS
    assert result(other.get(page(SHELTER))) == NO_ACCESS


def test_a_waiting_shelter_reads_its_page_and_cannot_change_it(client: TestClient) -> None:
    member, slug = new_shelter(client)
    waiting = (403, {"detail": "Waiting for review"})

    assert member.get(page(slug)).json()["team"] == []
    assert result(member.put(page(slug, "/about"), json={"about": "Hi", "locale": "en"})) == waiting
    assert result(upload(member, page(slug, "/photo"))) == waiting
    assert member.get(page(slug)).json()["about"] is None


def test_a_rejected_shelter_cannot_change_its_page(client: TestClient, engine: Engine) -> None:
    member = client_of(client, engine, SHELTER)
    set_status(engine, SHELTER, "rejected")
    rejected = (403, {"detail": "Shelter rejected"})

    assert result(member.put(page(end="/about"), json={"about": "Hi", "locale": "en"})) == rejected
    assert result(upload(member, page(end="/photo"))) == rejected


def test_a_change_without_login_gives_401(client: TestClient) -> None:
    for shelter in (SHELTER, "paws-haven-kl"):
        hi = {"about": "Hi", "locale": "en"}
        assert result(client.put(page(shelter, "/about"), json=hi)) == LOGIN
        assert result(upload(client, page(shelter, "/photo"))) == LOGIN
