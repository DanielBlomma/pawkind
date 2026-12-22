"""B-71 K3: the API loads the adoption-wait model only when the SHA-256 of the file agrees.

Each case starts a new Python process that imports the API with ADOPTION_MANIFEST_PATH, as the
API does when it starts. One changed byte is enough to refuse the file, also when the JSON has
the same values.
"""

import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path
from typing import Any

import pytest

API = Path(__file__).resolve().parents[2]
MODEL: dict[str, Any] = {
    "version": "1.0.0",
    "terms": {},
    "dense": [],
    "mean": [],
    "scale": [],
    "dense_coef": [],
}
MODEL |= {"intercept": 0.0, "cuts": [0.0], "high_wait_class": 1}


def loaded(manifest: Path, model: Path | None = None) -> str:
    """The text that the API process gives: "model" or "none", and its log."""
    code = "from app import adoption; print('model' if adoption.MODEL else 'none')"
    env = {**os.environ, "ADOPTION_MANIFEST_PATH": str(manifest)}
    env.pop("ADOPTION_MODEL_PATH", None)
    if model:
        env["ADOPTION_MODEL_PATH"] = str(model)
    done = subprocess.run(
        [sys.executable, "-c", code], cwd=API, env=env, capture_output=True, text=True, check=True
    )
    return done.stdout.strip() + "\n" + done.stderr


def setup(folder: Path) -> Path:
    path = folder / "model.weights.json"
    path.write_text(json.dumps(MODEL), encoding="utf-8")
    sha256 = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest = {"version": "1.0.0", "file": path.name, "sha256": sha256}
    (folder / "adoption-manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    return path


def test_the_api_loads_a_file_that_agrees(tmp_path: Path) -> None:
    setup(tmp_path)

    assert loaded(tmp_path / "adoption-manifest.json").startswith("model\n")


@pytest.mark.parametrize("change", [b" ", b"\n"])
def test_one_added_byte_with_the_same_values_is_refused(tmp_path: Path, change: bytes) -> None:
    path = setup(tmp_path)
    path.write_bytes(path.read_bytes() + change)
    assert json.loads(path.read_bytes()) == MODEL

    result = loaded(tmp_path / "adoption-manifest.json")
    assert result.startswith("none\n")
    assert "No adoption-wait model" in result and "SHA-256" in result


def test_one_changed_byte_is_refused(tmp_path: Path) -> None:
    path = setup(tmp_path)
    path.write_bytes(path.read_bytes().replace(b'"cuts": [0.0]', b'"cuts": [1.0]'))

    assert loaded(tmp_path / "adoption-manifest.json").startswith("none\n")


@pytest.mark.parametrize("change", [b"", b" "])
def test_the_deploy_paths_check_the_sha256(tmp_path: Path, change: bytes) -> None:
    """B-86: the deploy gives both paths, as the bucket mount does. A changed file: no model."""
    mounted = tmp_path / "models" / "adoption" / "model.json"
    mounted.parent.mkdir(parents=True)
    path = setup(tmp_path).rename(mounted)
    path.write_bytes(path.read_bytes() + change)

    result = loaded(tmp_path / "adoption-manifest.json", path)
    assert result.startswith("none\n" if change else "model\n")
