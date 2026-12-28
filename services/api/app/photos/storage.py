"""One storage interface for the photo files, with two backends (B-23).

MEDIA_STORAGE selects the backend: "local" (the default, the folder MEDIA_DIR) in development,
or "gcs" (the bucket MEDIA_BUCKET) in deployment. The app never makes a bucket.
"""

import os
from collections.abc import Callable
from functools import cache
from pathlib import Path
from typing import Any, Protocol

DEFAULT_DIR = Path(__file__).resolve().parents[2] / "media"


class Storage(Protocol):
    def save(self, key: str, data: bytes, content_type: str) -> None: ...

    def exists(self, key: str) -> bool: ...

    def read(self, key: str) -> bytes | None: ...

    def delete(self, key: str) -> None: ...


class LocalStorage:
    """The files in a local folder. The key is the path below the folder."""

    def __init__(self, root: Path) -> None:
        self.root = root

    def save(self, key: str, data: bytes, content_type: str) -> None:
        path = self.root / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)

    def exists(self, key: str) -> bool:
        return (self.root / key).is_file()

    def read(self, key: str) -> bytes | None:
        path = self.root / key
        return path.read_bytes() if path.is_file() else None

    def delete(self, key: str) -> None:
        (self.root / key).unlink(missing_ok=True)


class GcsStorage:
    """The files in a Google Cloud Storage bucket. The key is the object name."""

    def __init__(self, bucket: Any) -> None:
        self.bucket = bucket

    def save(self, key: str, data: bytes, content_type: str) -> None:
        self.bucket.blob(key).upload_from_string(data, content_type=content_type)

    def exists(self, key: str) -> bool:
        return bool(self.bucket.blob(key).exists())

    def read(self, key: str) -> bytes | None:
        blob = self.bucket.blob(key)
        return blob.download_as_bytes() if blob.exists() else None

    def delete(self, key: str) -> None:
        blob = self.bucket.blob(key)
        if blob.exists():
            blob.delete()


@cache
def get_storage() -> Storage:
    """A FastAPI dependency: the backend of the MEDIA_STORAGE setting."""
    backend = os.environ.get("MEDIA_STORAGE", "local")
    if backend == "local":
        return LocalStorage(Path(os.environ.get("MEDIA_DIR") or DEFAULT_DIR))
    if backend == "gcs":
        from google.cloud import storage

        return GcsStorage(storage.Client().bucket(os.environ["MEDIA_BUCKET"]))
    raise RuntimeError(f"Unknown MEDIA_STORAGE {backend!r}: use local or gcs.")


def storage_opener() -> Callable[[], Storage]:
    """A FastAPI dependency for an endpoint that needs the storage only in some cases. The storage
    starts at the call, so its failure stops only these cases.
    """
    return get_storage
