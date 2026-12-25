"""B-166: the API starts with a wrong or missing species file, and a photo gets no suggestion.

Each test starts the API in a new process with the settings of the staging deploy
(infra/species-model.sh), on a folder with the small test model of test_species_model.py.
"""

import json
import os
import subprocess
import sys
import tempfile
import time
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from pathlib import Path

import httpx2
import pytest
from sqlalchemy import URL

from app import species
from tests.api.test_species_model import API, RED, TEST_WEIGHTS, photo, sha256, write

WEIGHTS = "species-test.weights.json"


def keep(folder: Path) -> None:
    """The folder is correct."""


def change_weights(folder: Path) -> None:
    (folder / WEIGHTS).write_text(json.dumps({**TEST_WEIGHTS, "intercept": 9.0}), encoding="utf-8")


def remove_weights(folder: Path) -> None:
    (folder / WEIGHTS).unlink()


def change_weights_and_manifest(folder: Path) -> None:
    """The new files agree with each other, but the manifest is not the committed manifest."""
    write(folder, {**TEST_WEIGHTS, "intercept": 9.0})


@contextmanager
def api(env: dict[str, str], log: Path) -> Iterator[httpx2.Client]:
    """A client of a new API process, after its first answer. It uses a socket file, not a port."""
    with tempfile.TemporaryDirectory() as folder, log.open("wb") as output:
        uds = f"{folder}/api.sock"
        command = [sys.executable, "-m", "uvicorn", "app.main:app", "--uds", uds]
        process = subprocess.Popen(
            command, cwd=API, env={**os.environ, **env}, stdout=output, stderr=output
        )
        transport = httpx2.HTTPTransport(uds=uds)
        try:
            with httpx2.Client(base_url="http://api", transport=transport, timeout=30) as client:
                wait_for_health(client, process, log)
                yield client
        finally:
            process.terminate()
            process.wait(timeout=30)


def wait_for_health(client: httpx2.Client, process: subprocess.Popen[bytes], log: Path) -> None:
    deadline = time.monotonic() + 60
    while time.monotonic() < deadline and process.poll() is None:
        try:
            assert client.get("/health").status_code == 200
            return
        except httpx2.ConnectError:
            time.sleep(0.1)
    pytest.fail(f"The API did not start:\n{log.read_text(encoding='utf-8')}")


@pytest.mark.parametrize(
    ("change", "expected", "words"),
    [
        (keep, "cat", None),
        (change_weights, None, WEIGHTS),
        (remove_weights, None, WEIGHTS),
        (change_weights_and_manifest, None, species.MANIFEST),
    ],
)
def test_the_api_starts_and_suggests_only_with_the_correct_files(
    change: Callable[[Path], None],
    expected: str | None,
    words: str | None,
    tmp_path: Path,
    migrated_db: URL,
) -> None:
    folder = tmp_path / "species"
    folder.mkdir()
    manifest = write(folder, TEST_WEIGHTS)
    env = {
        "DATABASE_URL": migrated_db.render_as_string(False),
        "SPECIES_MANIFEST_PATH": str(manifest),
        "SPECIES_MANIFEST_SHA256": sha256(manifest),
        "SPECIES_MODEL_PATH": str(folder / WEIGHTS),
        "SPECIES_ONNX_PATH": str(folder / species.ONNX_FILE),
    }
    change(folder)
    log = tmp_path / "api.log"

    with api(env, log) as client:
        files = {"file": ("photo.jpg", photo(RED), "image/jpeg")}
        response = client.post("/species/suggestion", files=files)

    assert response.status_code == 200
    suggestion = response.json()["suggestion"]
    assert (suggestion and suggestion["species"]) == expected
    messages = [line for line in log.read_text().splitlines() if "No species model" in line]
    assert len(messages) == (0 if expected else 1)
    assert words is None or words in messages[0]
