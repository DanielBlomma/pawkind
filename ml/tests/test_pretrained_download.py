"""ensure_pretrained with a synthetic download: two calls at the same time, and failed downloads."""

import hashlib
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest

import photo_model
from photo_model import PRETRAINED, ensure_pretrained

PAYLOAD = b"synthetic onnx bytes"


@pytest.fixture
def download(monkeypatch):
    """A fake urlretrieve that writes the given bytes, and the pinned SHA-256 of PAYLOAD."""
    monkeypatch.setitem(PRETRAINED, "sha256", hashlib.sha256(PAYLOAD).hexdigest())
    calls = []

    def fake(content=PAYLOAD, error=None):
        def urlretrieve(url, filename):
            calls.append(url)
            Path(filename).write_bytes(content)
            if error:
                raise error

        monkeypatch.setattr(photo_model.urllib.request, "urlretrieve", urlretrieve)
        return calls

    return fake


def test_two_calls_at_the_same_time_in_one_empty_folder_both_return_the_pinned_file(
    tmp_path, download, monkeypatch
):
    download()
    barrier = threading.Barrier(2, timeout=10)
    real_sha256_of = photo_model.sha256_of

    def sha256_then_wait(path):
        digest = real_sha256_of(path)
        if Path(path).suffix == ".partial":
            barrier.wait()  # Both calls passed the SHA-256 check before one of them replaces.
        return digest

    monkeypatch.setattr(photo_model, "sha256_of", sha256_then_wait)
    with ThreadPoolExecutor(2) as pool:
        futures = [pool.submit(ensure_pretrained, tmp_path) for _ in range(2)]
        paths = [future.result() for future in futures]

    final = tmp_path / "dinov2-small.onnx"
    assert paths == [final, final]
    assert real_sha256_of(final) == PRETRAINED["sha256"]
    assert [p.name for p in tmp_path.iterdir()] == [final.name]


def test_a_valid_final_file_is_returned_without_a_download(tmp_path, download):
    calls = download()
    final = tmp_path / "dinov2-small.onnx"
    final.write_bytes(PAYLOAD)
    assert ensure_pretrained(tmp_path) == final
    assert calls == []


@pytest.mark.parametrize(
    ("content", "error", "raised"),
    [
        (b"not the pinned bytes", None, ValueError),
        (PAYLOAD[:5], OSError("network error"), OSError),
    ],
    ids=["wrong-sha256", "network-error"],
)
def test_a_failed_download_leaves_no_final_file_and_no_temporary_file(
    tmp_path, download, content, error, raised
):
    download(content, error)
    with pytest.raises(raised):
        ensure_pretrained(tmp_path)
    assert list(tmp_path.iterdir()) == []


def test_a_failed_download_does_not_change_an_invalid_final_file(tmp_path, download):
    download(b"not the pinned bytes")
    final = tmp_path / "dinov2-small.onnx"
    final.write_bytes(b"old invalid bytes")
    with pytest.raises(ValueError):
        ensure_pretrained(tmp_path)
    assert final.read_bytes() == b"old invalid bytes"
    assert [p.name for p in tmp_path.iterdir()] == [final.name]
