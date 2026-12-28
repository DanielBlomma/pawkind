"""B-23: one storage interface, two backends. The setting MEDIA_STORAGE selects the backend.

The Google Cloud Storage backend is tested with a fake client: no bucket, no GCP project.
"""

from collections.abc import Iterator
from pathlib import Path

import pytest
from google.cloud import storage

from app.photos.storage import GcsStorage, LocalStorage, get_storage

KEY = "shelters/a/campaigns/b/c.jpg"


class FakeBlob:
    def __init__(self, bucket: "FakeBucket", name: str) -> None:
        self.bucket, self.name = bucket, name

    def upload_from_string(self, data: bytes, content_type: str) -> None:
        self.bucket.objects[self.name] = (data, content_type)

    def exists(self) -> bool:
        return self.name in self.bucket.objects

    def download_as_bytes(self) -> bytes:
        return self.bucket.objects[self.name][0]

    def delete(self) -> None:
        del self.bucket.objects[self.name]


class FakeBucket:
    def __init__(self, name: str = "fake") -> None:
        self.name = name
        self.objects: dict[str, tuple[bytes, str]] = {}

    def blob(self, name: str) -> FakeBlob:
        return FakeBlob(self, name)


class FakeClient:
    def bucket(self, name: str) -> FakeBucket:
        return FakeBucket(name)


@pytest.fixture(autouse=True)
def fresh_setting() -> Iterator[None]:
    get_storage.cache_clear()
    yield
    get_storage.cache_clear()


def test_the_gcs_backend_saves_reads_and_deletes() -> None:
    bucket = FakeBucket()
    backend = GcsStorage(bucket)
    assert backend.read(KEY) is None and not backend.exists(KEY)
    backend.save(KEY, b"pixels", "image/jpeg")
    assert backend.exists(KEY)
    assert bucket.objects == {KEY: (b"pixels", "image/jpeg")}
    assert backend.read(KEY) == b"pixels"
    backend.delete(KEY)
    backend.delete(KEY)
    assert bucket.objects == {} and backend.read(KEY) is None


def test_the_local_backend_saves_reads_and_deletes(tmp_path: Path) -> None:
    backend = LocalStorage(tmp_path)
    assert backend.read(KEY) is None
    backend.save(KEY, b"pixels", "image/jpeg")
    assert (tmp_path / KEY).read_bytes() == b"pixels" and backend.read(KEY) == b"pixels"
    backend.delete(KEY)
    backend.delete(KEY)
    assert backend.read(KEY) is None


def test_the_setting_selects_gcs(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MEDIA_STORAGE", "gcs")
    monkeypatch.setenv("MEDIA_BUCKET", "pawkind-test-media")
    monkeypatch.setattr(storage, "Client", FakeClient)
    backend = get_storage()
    assert isinstance(backend, GcsStorage) and backend.bucket.name == "pawkind-test-media"


def test_the_default_is_the_local_folder(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.delenv("MEDIA_STORAGE", raising=False)
    monkeypatch.setenv("MEDIA_DIR", str(tmp_path))
    backend = get_storage()
    assert isinstance(backend, LocalStorage) and backend.root == tmp_path


def test_an_unknown_setting_stops_the_app(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MEDIA_STORAGE", "ftp")
    with pytest.raises(RuntimeError, match="use local or gcs"):
        get_storage()
