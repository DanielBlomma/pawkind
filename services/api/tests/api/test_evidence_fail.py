"""B-156: a failed or a parallel upload of the evidence leaves at most one file, the correct one."""

from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.photos.storage import LocalStorage
from tests.api.evidence import NO_FILE, answer, own, pdf_bytes, put, row
from tests.api.isolation_photos import files
from tests.api.photos import image_bytes
from tests.api.shelter_campaigns import add_photo, create, publish, status_of
from tests.api.test_shelter_page_race import PausedStorage, member, paused, storage

__all__ = ["storage"]  # The fixture of the paused storage.


def silent(client: TestClient, engine: Engine) -> TestClient:
    """A member with a client that gives the 500 answer, as a real client gets it."""
    staff = member(client, engine, "one")
    return TestClient(
        client.app,
        base_url=str(client.base_url),
        cookies=dict(staff.cookies),
        raise_server_exceptions=False,
    )


def test_a_storage_error_keeps_no_record(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    staff = silent(client, engine)
    campaign = create(staff)["id"]
    before = row(engine, campaign)

    def broken(self: LocalStorage, key: str, data: bytes, content_type: str) -> None:
        raise OSError("The storage has no answer")

    with monkeypatch.context() as patch:
        patch.setattr(LocalStorage, "save", broken)
        assert put(staff, campaign, image_bytes("PNG")).status_code == 500
    assert row(engine, campaign) == before
    assert answer(staff.get(own(campaign))) == NO_FILE
    assert put(staff, campaign, pdf_bytes()).status_code == 204


def test_after_a_failed_commit_the_next_file_takes_its_place(
    client: TestClient, engine: Engine, monkeypatch: pytest.MonkeyPatch
) -> None:
    """The file of the failed upload is in the storage. No record has it, and the next upload,
    also of a different file, writes the same object again.
    """
    staff = silent(client, engine)
    campaign = create(staff)["id"]
    commit = Session.commit

    def lost(self: Session) -> None:
        if files(client):
            raise OperationalError("COMMIT", None, Exception("lost connection"))
        commit(self)

    with monkeypatch.context() as patch:
        patch.setattr(Session, "commit", lost)
        assert put(staff, campaign, image_bytes("PNG")).status_code == 500
    assert len(files(client)) == 1 and row(engine, campaign)[2] is None
    assert answer(staff.get(own(campaign))) == NO_FILE

    pdf = pdf_bytes()
    assert put(staff, campaign, pdf).status_code == 204
    got = staff.get(own(campaign))
    assert (got.content, got.headers["content-type"]) == (pdf, "application/pdf")
    assert len(files(client)) == 1


def test_a_draft_can_store_a_lost_file_again(client: TestClient, engine: Engine) -> None:
    """The record has a key, but the storage has no file."""
    staff = member(client, engine, "one")
    campaign = create(staff)["id"]
    assert put(staff, campaign, pdf_bytes()).status_code == 204
    files(client)[0].unlink()
    assert answer(staff.get(own(campaign))) == NO_FILE
    assert put(staff, campaign, image_bytes("PNG")).status_code == 204
    assert staff.get(own(campaign)).headers["content-type"] == "image/png"
    assert len(files(client)) == 1


@pytest.mark.parametrize(("width", "expected"), [(200, 204), (300, 409)])
def test_two_uploads_at_the_same_time_keep_the_first(
    client: TestClient, engine: Engine, storage: PausedStorage, width: int, expected: int
) -> None:
    one, two = member(client, engine, "one"), member(client, engine, "two")
    campaign = create(one)["id"]
    first = paused(storage, "save", lambda: put(one, campaign, pdf_bytes()))
    second = ThreadPoolExecutor(1).submit(lambda: put(two, campaign, pdf_bytes(width)))
    with pytest.raises(TimeoutError):
        second.result(timeout=0.5)  # It waits for the lock of the first.
    storage.go.set()
    assert (first.result(10).status_code, second.result(10).status_code) == (204, expected)
    assert one.get(own(campaign)).content == pdf_bytes()
    assert len(files(client)) == 1


def test_a_send_waits_for_the_upload(
    client: TestClient, engine: Engine, storage: PausedStorage
) -> None:
    """The moderator gets the campaign only after the commit of its file."""
    one, two = member(client, engine, "one"), member(client, engine, "two")
    campaign = create(one)["id"]
    add_photo(one, campaign)
    upload = paused(storage, "save", lambda: put(one, campaign, pdf_bytes()))
    sent = ThreadPoolExecutor(1).submit(lambda: publish(two, campaign, 1))
    with pytest.raises(TimeoutError):
        sent.result(timeout=0.5)
    assert status_of(engine, campaign) == "draft"
    storage.go.set()
    assert (upload.result(10).status_code, sent.result(10).status_code) == (204, 200)
    assert put(two, campaign, pdf_bytes()).status_code == 409
    assert one.get(own(campaign)).content == pdf_bytes()
