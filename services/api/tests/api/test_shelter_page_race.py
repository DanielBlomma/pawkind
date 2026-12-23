"""B-75: two requests at the same time on the photos of a shelter page leave no file and no 500.

A storage that pauses in save (before the commit) or in delete (after the commit) makes the
requests overlap at a known point.
"""

import threading
from collections.abc import Callable, Iterator
from concurrent.futures import Future, ThreadPoolExecutor
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine

from app.main import app
from app.photos.storage import LocalStorage, get_storage
from tests.api.isolation_photos import files
from tests.api.login import account, log_in
from tests.api.pages import SHELTER, added, page, upload


class PausedStorage(LocalStorage):
    """A local storage that stops one time in save or in delete, until the test lets it go."""

    def __init__(self, root: Path) -> None:
        super().__init__(root)
        self.pause_in = ""
        self.reached = threading.Event()
        self.go = threading.Event()

    def stop(self, method: str) -> None:
        if self.pause_in == method:
            self.pause_in = ""
            self.reached.set()
            assert self.go.wait(10)

    def save(self, key: str, data: bytes, content_type: str) -> None:
        super().save(key, data, content_type)
        self.stop("save")

    def delete(self, key: str) -> None:
        self.stop("delete")
        super().delete(key)


@pytest.fixture
def storage(client: TestClient, media: Path) -> Iterator[PausedStorage]:
    paused = PausedStorage(media)
    app.dependency_overrides[get_storage] = lambda: paused
    yield paused
    paused.go.set()


def member(client: TestClient, engine: Engine, name: str) -> TestClient:
    other = TestClient(client.app, base_url=str(client.base_url))
    assert log_in(other, account(engine, SHELTER, f"{name}@{SHELTER}.example")).status_code == 200
    return other


def paused(storage: PausedStorage, method: str, call: Callable[[], Response]) -> Future[Response]:
    """Start the call in a thread, and wait until it stops in the storage method."""
    storage.pause_in = method
    started = ThreadPoolExecutor(1).submit(call)
    assert storage.reached.wait(10)
    return started


def test_a_delete_during_a_person_photo_upload_leaves_no_file(
    client: TestClient, engine: Engine, storage: PausedStorage
) -> None:
    one, two = member(client, engine, "one"), member(client, engine, "two")
    person = added(one)
    uploading = paused(storage, "save", lambda: upload(one, page(end=f"/team/{person}/photo")))

    deleting = ThreadPoolExecutor(1).submit(lambda: two.delete(page(end=f"/team/{person}")))
    with pytest.raises(TimeoutError):
        deleting.result(timeout=0.5)  # The delete waits for the lock of the upload.
    storage.go.set()

    assert uploading.result(10).status_code == 200
    assert deleting.result(10).status_code == 204
    assert files(client) == []


def test_a_shelter_photo_upload_answers_after_a_newer_upload(
    client: TestClient, engine: Engine, storage: PausedStorage
) -> None:
    one, two = member(client, engine, "one"), member(client, engine, "two")
    assert upload(one, page(end="/photo")).status_code == 200
    second = paused(storage, "delete", lambda: upload(one, page(end="/photo")))

    third = upload(two, page(end="/photo"))  # It deletes the photo of the second upload.
    storage.go.set()

    assert third.status_code == 200
    response = second.result(10)
    assert (response.status_code, response.json()["content_type"]) == (200, "image/jpeg")
    assert len(files(client)) == 1


def test_a_person_photo_upload_answers_after_the_person_is_removed(
    client: TestClient, engine: Engine, storage: PausedStorage
) -> None:
    one, two = member(client, engine, "one"), member(client, engine, "two")
    person = added(one)
    assert upload(one, page(end=f"/team/{person}/photo")).status_code == 200
    second = paused(storage, "delete", lambda: upload(one, page(end=f"/team/{person}/photo")))

    removed = two.delete(page(end=f"/team/{person}"))
    storage.go.set()

    assert removed.status_code == 204
    response = second.result(10)
    assert (response.status_code, response.json()["id"]) == (200, person)
    assert files(client) == []
