"""B-205: the API decodes one uploaded photo at a time, because two large photos need more memory
than Cloud Run gives. All routes that keep a photo share the limit.

The first upload stops in the decode. The second upload is for a different shelter, thus the two
uploads never wait for the same database row.
"""

import io
import threading
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import Engine

from app.evidence import routes as evidence_routes
from app.photos import clean
from app.photos import routes as photo_routes
from app.shelter_pages import edit, team
from tests.api import evidence, pages, photos
from tests.api.shelter_campaigns import create, member

COLORS = {"red": (255, 0, 0), "blue": (0, 0, 255)}
REFUSED = {
    "a broken photo": (b"This is not an image.", 422),
    "a photo with too many pixels": (photos.png_header(5000, 7001), 413),
}


@dataclass
class Target:
    """A place of one photo: the upload gives this status, and read gives the stored photo."""

    send: Callable[[bytes], int]
    read: Callable[[], bytes]
    status: int


def body(staff: TestClient, path: str) -> bytes:
    response = staff.get(path)
    assert response.status_code == 200, response.text
    return response.content


def campaign_photo(staff: TestClient, shelter: str) -> Target:
    slug = create(staff, shelter)["id"]

    def read() -> bytes:
        (photo,) = staff.get(photos.own(slug, shelter)).json()
        return body(staff, photos.own(slug, shelter, f"/{photo['id']}"))

    return Target(lambda data: photos.upload(staff, data, slug, shelter).status_code, read, 201)


def evidence_image(staff: TestClient, shelter: str) -> Target:
    slug = create(staff, shelter)["id"]
    return Target(
        lambda data: evidence.put(staff, slug, data, shelter).status_code,
        lambda: body(staff, evidence.own(slug, shelter)),
        204,
    )


def put(staff: TestClient, path: str, data: bytes) -> int:
    return staff.put(path, files={"file": ("photo", data)}).status_code


def shelter_photo(staff: TestClient, shelter: str) -> Target:
    return Target(
        lambda data: put(staff, pages.page(shelter, "/photo"), data),
        lambda: body(staff, staff.get(pages.page(shelter)).json()["photo"]),
        200,
    )


def person_photo(staff: TestClient, shelter: str) -> Target:
    person = pages.added(staff, shelter)

    def read() -> bytes:
        team = staff.get(pages.page(shelter)).json()["team"]
        return body(staff, next(one["photo"] for one in team if one["id"] == person))

    path = pages.page(shelter, f"/team/{person}/photo")
    return Target(lambda data: put(staff, path, data), read, 200)


Make = Callable[[TestClient, str], Target]
EACH = [campaign_photo, evidence_image, shelter_photo, person_photo]
PAIRS = list(zip(EACH, EACH[1:] + EACH[:1], strict=True))


def png(color: str) -> bytes:
    out = io.BytesIO()
    Image.new("RGB", (32, 24), color).save(out, format="PNG")
    return out.getvalue()


def color_of(data: bytes) -> object:
    return Image.open(io.BytesIO(data)).convert("RGB").getpixel((5, 5))


class PausedDecode:
    """The decode of a photo. The first one stops until the test lets it go."""

    def __init__(self) -> None:
        self.calls = 0
        self.reached = threading.Event()
        self.go = threading.Event()
        self.decode = clean.opened

    def __call__(self, data: bytes) -> Image.Image:
        self.calls += 1
        if self.calls == 1:
            self.reached.set()
            assert self.go.wait(10)
        return self.decode(data)


class WatchedLock:
    """The lock of a route. It tells the test when an upload finds the lock held and waits."""

    def __init__(self, lock: threading.Lock, waits: threading.Event) -> None:
        self.lock = lock
        self.waits = waits

    def __enter__(self) -> None:
        if not self.lock.acquire(blocking=False):
            self.waits.set()
            self.lock.acquire()

    def __exit__(self, *_: object) -> None:
        self.lock.release()


@pytest.fixture
def waits(monkeypatch: pytest.MonkeyPatch) -> threading.Event:
    event = threading.Event()
    for module in (photo_routes, evidence_routes, edit, team):
        monkeypatch.setattr(module, "ONE_UPLOAD", WatchedLock(module.ONE_UPLOAD, event))
    return event


@pytest.mark.parametrize(("one", "two"), PAIRS)
def test_a_second_upload_waits_for_the_first_and_both_photos_are_saved(
    client: TestClient,
    engine: Engine,
    monkeypatch: pytest.MonkeyPatch,
    waits: threading.Event,
    one: Make,
    two: Make,
) -> None:
    first = one(member(client, engine), pages.SHELTER)
    second = two(member(client, engine, pages.OTHER), pages.OTHER)
    decode = PausedDecode()
    monkeypatch.setattr(clean, "opened", decode)

    with ThreadPoolExecutor(2) as pool:
        try:
            red = pool.submit(first.send, png("red"))
            assert decode.reached.wait(10)
            blue = pool.submit(second.send, png("blue"))
            assert waits.wait(5), "The second upload did not wait for the first."

            assert (decode.calls, blue.done()) == (1, False)
            # The upload that waits has no database connection, and a public page answers.
            assert engine.pool.checkedout() == 1  # type: ignore[attr-defined]
            assert client.get(f"/campaigns/{photos.CAMPAIGN}").status_code == 200
        finally:
            decode.go.set()
        assert (red.result(10), blue.result(10)) == (first.status, second.status)

    assert color_of(first.read()) == COLORS["red"]
    assert color_of(second.read()) == COLORS["blue"]


@pytest.mark.parametrize("fault", REFUSED)
@pytest.mark.parametrize("make", EACH)
def test_an_upload_works_after_an_upload_that_failed(
    client: TestClient, engine: Engine, make: Make, fault: str
) -> None:
    data, status = REFUSED[fault]
    target = make(member(client, engine), pages.SHELTER)

    assert target.send(data) == status
    assert not clean.ONE_UPLOAD.locked()  # Else the next upload waits with no end.
    assert target.send(png("blue")) == target.status
    assert color_of(target.read()) == COLORS["blue"]
