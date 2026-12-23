"""B-152 tester proof: ensure_pretrained with a synthetic download, no network and no Kaggle data.

K1: two or more calls at the same time in one folder all return the pinned file.
K2: a failed download leaves no invalid final file and no temporary file.
"""

import hashlib
import os
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest

import photo_model
from photo_model import PRETRAINED, ensure_pretrained

PAYLOAD = b"synthetic onnx bytes for the tester"
OLD = b"old invalid bytes"
FINAL = "dinov2-small.onnx"


@pytest.fixture
def pinned(monkeypatch):
    monkeypatch.setitem(PRETRAINED, "sha256", hashlib.sha256(PAYLOAD).hexdigest())


def files(folder: Path) -> list[str]:
    return sorted(p.name for p in folder.iterdir())


def is_pinned(path: Path) -> bool:
    return hashlib.sha256(path.read_bytes()).hexdigest() == PRETRAINED["sha256"]


def start(name: str, folder: Path, outcome: dict) -> threading.Thread:
    """Run ensure_pretrained in a thread with a name, and keep its path or its error."""

    def target():
        try:
            outcome[name] = ensure_pretrained(folder)
        except BaseException as error:  # noqa: BLE001 - the test examines the error.
            outcome[name] = error

    thread = threading.Thread(target=target, name=name)
    thread.start()
    return thread


@pytest.mark.parametrize("repeat", range(5))
@pytest.mark.parametrize("old_final", [False, True], ids=["empty", "old-invalid-final"])
@pytest.mark.parametrize("calls", [2, 3, 8])
def test_k1_calls_at_the_same_time_all_return_the_pinned_file(
    tmp_path, pinned, monkeypatch, calls, old_final, repeat
):
    if old_final:
        (tmp_path / FINAL).write_bytes(OLD)
    written = threading.Barrier(calls, timeout=10)
    checked = threading.Barrier(calls, timeout=10)
    temporary = []
    real_sha256_of = photo_model.sha256_of

    def urlretrieve(url, filename):
        temporary.append(Path(filename))
        Path(filename).write_bytes(PAYLOAD)
        written.wait()  # All calls wrote their download before one of them reads it.

    def sha256_then_wait(path):
        digest = real_sha256_of(path)
        if Path(path).suffix == ".partial":
            checked.wait()  # All calls passed the SHA-256 check before one of them replaces.
        return digest

    monkeypatch.setattr(photo_model.urllib.request, "urlretrieve", urlretrieve)
    monkeypatch.setattr(photo_model, "sha256_of", sha256_then_wait)
    with ThreadPoolExecutor(calls) as pool:
        futures = [pool.submit(ensure_pretrained, tmp_path) for _ in range(calls)]
        paths = [future.result() for future in futures]

    final = tmp_path / FINAL
    assert paths == [final] * calls
    assert is_pinned(final)
    assert files(tmp_path) == [FINAL]
    assert len(set(temporary)) == calls
    assert all(p.parent == tmp_path and p.suffix == ".partial" for p in temporary)


@pytest.mark.parametrize("old_final", [False, True], ids=["empty", "old-invalid-final"])
@pytest.mark.parametrize(
    ("content", "error", "raised"),
    [
        (PAYLOAD[:5], OSError("network error"), OSError),
        (b"not the pinned bytes", None, ValueError),
        (PAYLOAD[:5], KeyboardInterrupt(), KeyboardInterrupt),
    ],
    ids=["network-error", "wrong-sha256", "interrupt"],
)
def test_k2_a_failed_download_leaves_no_temporary_file_and_no_new_final_file(
    tmp_path, pinned, monkeypatch, content, error, raised, old_final
):
    def urlretrieve(url, filename):
        Path(filename).write_bytes(content)
        if error:
            raise error

    monkeypatch.setattr(photo_model.urllib.request, "urlretrieve", urlretrieve)
    if old_final:
        (tmp_path / FINAL).write_bytes(OLD)
    with pytest.raises(raised):
        ensure_pretrained(tmp_path)
    if old_final:
        assert files(tmp_path) == [FINAL]
        assert (tmp_path / FINAL).read_bytes() == OLD
    else:
        assert files(tmp_path) == []


def test_k2_a_final_file_with_a_wrong_sha256_is_replaced_after_a_failed_call(
    tmp_path, pinned, monkeypatch
):
    final = tmp_path / FINAL
    final.write_bytes(OLD)
    fail = {"on": True}

    def urlretrieve(url, filename):
        Path(filename).write_bytes(PAYLOAD[:5] if fail["on"] else PAYLOAD)
        if fail["on"]:
            raise OSError("network error")

    monkeypatch.setattr(photo_model.urllib.request, "urlretrieve", urlretrieve)
    with pytest.raises(OSError):
        ensure_pretrained(tmp_path)
    assert final.read_bytes() == OLD
    assert files(tmp_path) == [FINAL]

    fail["on"] = False
    assert ensure_pretrained(tmp_path) == final
    assert is_pinned(final)
    assert files(tmp_path) == [FINAL]


def test_k2_a_valid_final_file_is_returned_unchanged_without_a_download(
    tmp_path, pinned, monkeypatch
):
    final = tmp_path / FINAL
    final.write_bytes(PAYLOAD)
    os.utime(final, ns=(1_000_000_000, 1_000_000_000))
    calls = []
    monkeypatch.setattr(photo_model.urllib.request, "urlretrieve", lambda *a: calls.append(a))
    assert ensure_pretrained(tmp_path) == final
    assert calls == []
    assert final.read_bytes() == PAYLOAD
    assert final.stat().st_mtime_ns == 1_000_000_000
    assert files(tmp_path) == [FINAL]


def two_downloads(monkeypatch, first: str) -> tuple[threading.Event, list[Path]]:
    """A valid call and a failed call that both start a download on an empty folder.

    The call that is not first waits for the returned event at its pause point:
    the failed call before it writes, the valid call after it wrote its temporary file.
    """
    both_started = threading.Barrier(2, timeout=10)
    valid_written = threading.Event()
    release = threading.Event()
    valid_temporary = []

    def urlretrieve(url, filename):
        both_started.wait()  # Both calls found no final file and started a download.
        name = threading.current_thread().name
        if name == "fail":
            assert (release if first == "valid" else valid_written).wait(10)
            Path(filename).write_bytes(PAYLOAD[:5])
            raise OSError("network error")
        valid_temporary.append(Path(filename))
        Path(filename).write_bytes(PAYLOAD)
        valid_written.set()
        if first == "fail":
            assert release.wait(10)

    monkeypatch.setattr(photo_model.urllib.request, "urlretrieve", urlretrieve)
    return release, valid_temporary


def test_k2_a_failed_call_after_a_valid_call_does_not_change_the_valid_final_file(
    tmp_path, pinned, monkeypatch
):
    release, _ = two_downloads(monkeypatch, "valid")
    outcome = {}
    threads = [start(name, tmp_path, outcome) for name in ("valid", "fail")]
    final = tmp_path / FINAL
    try:
        threads[0].join(10)
        assert outcome["valid"] == final
        before = (final.read_bytes(), final.stat().st_mtime_ns)
    finally:
        release.set()
        threads[1].join(10)

    assert isinstance(outcome["fail"], OSError)
    assert (final.read_bytes(), final.stat().st_mtime_ns) == before
    assert is_pinned(final)
    assert files(tmp_path) == [FINAL]


def test_k2_a_failed_call_beside_a_paused_valid_call_leaves_only_the_valid_download(
    tmp_path, pinned, monkeypatch
):
    release, valid_temporary = two_downloads(monkeypatch, "fail")
    outcome = {}
    threads = [start(name, tmp_path, outcome) for name in ("valid", "fail")]
    try:
        threads[1].join(10)
        assert isinstance(outcome["fail"], OSError)
        assert files(tmp_path) == [valid_temporary[0].name]  # No final file, no other file.
    finally:
        release.set()
        threads[0].join(10)

    final = tmp_path / FINAL
    assert outcome["valid"] == final
    assert is_pinned(final)
    assert files(tmp_path) == [FINAL]
