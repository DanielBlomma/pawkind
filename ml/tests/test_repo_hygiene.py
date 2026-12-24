"""The public repository must contain no Pawpularity data, no model file and no Kaggle token."""

import json
import subprocess
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
DATA_NAMES = {"train.csv", "test.csv", "duplicate_groups.csv"}
TOKEN_NAMES = {"kaggle.json", "access_token", "access_token.txt"}
PHOTO_SUFFIXES = {".jpg", ".jpeg", ".png"}
# Hand-written fake models for the e2e tests: not trained on any data, so allowed.
E2E_FIXTURES = ("tests", "e2e")
GATE = Path("ml/species-gate")


def gate_test_photos() -> set[Path]:
    """The held-out Commons photos of the gate (B-173). photos.csv gives their open licences."""
    catalog = pd.read_csv(ROOT / GATE / "photos.csv", dtype=str)
    return {GATE / "test" / name for name in catalog.loc[catalog["set"] == "test", "file"]}


def test_the_committed_notebooks_have_no_outputs():
    for path in (ROOT / "ml/notebooks").glob("*.ipynb"):
        cells = json.loads(path.read_text(encoding="utf-8"))["cells"]
        code = [cell for cell in cells if cell["cell_type"] == "code"]
        assert [cell["outputs"] for cell in code if cell["outputs"]] == [], path.name
        assert [cell for cell in code if cell["execution_count"] is not None] == [], path.name


def test_git_tracks_no_data_and_no_token_files():
    listed = subprocess.run(
        ["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, check=True, text=True
    ).stdout
    files = [Path(name) for name in listed.split("\0") if name]
    allowed = gate_test_photos()
    forbidden = [
        str(path)
        for path in files
        if path.name in DATA_NAMES | TOKEN_NAMES
        or path.parts[:2] == ("ml", "data")
        or (path.name.endswith(".weights.json") and path.parts[:2] != E2E_FIXTURES)
        or (path.parts[0] == "ml" and path.suffix.lower() in PHOTO_SUFFIXES and path not in allowed)
    ]
    assert forbidden == []
