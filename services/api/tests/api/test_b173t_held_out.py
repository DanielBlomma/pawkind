"""B-173 criterion 3 (tester): at most 1 held-out photo that is not a cat or dog gets a suggestion.

The test posts each held-out photo of ml/species-gate/photos.csv to POST /species/suggestion with
the real files. It checks the photos, their licences, the manifest and the results file against
the count. Without the real weights file or the DINOv2 ONNX file, the test skips (as in CI).
"""

import csv
import hashlib
import json
import os
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import species
from tests.api.test_species_suggestion import ask

ROOT = Path(__file__).resolve().parents[4]
GATE = ROOT / "ml" / "species-gate"
RESULTS = ROOT / "ml" / "notebooks" / "results-species-gate.md"
MODEL_FILE = Path(
    os.environ.get("SPECIES_MODEL_PATH") or ROOT / "ml/models/species-logreg-1.0.0.weights.json"
)
ONNX_FILE = Path(
    os.environ.get("SPECIES_ONNX_PATH") or ROOT / "ml/data/pretrained/dinov2-small.onnx"
)
LICENCES = {"CC0", "Public domain"} | {
    f"CC {kind} {version}" for kind in ("BY", "BY-SA") for version in ("2.0", "2.5", "3.0", "4.0")
}


def catalog() -> list[dict[str, str]]:
    with (GATE / "photos.csv").open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def results_table() -> dict[str, list[str]]:
    """The rows of the held-out table of the results file, by file name."""
    rows = re.findall(r"^\| `([^`]+)` \|(.*)\|$", RESULTS.read_text(encoding="utf-8"), re.M)
    return {name: [cell.strip() for cell in rest.split("|")] for name, rest in rows}


def species_of(body: dict[str, object]) -> str | None:
    """None for exactly {"suggestion": None}, else the species of a valid suggestion."""
    if body == {"suggestion": None}:
        return None
    assert list(body) == ["suggestion"]
    suggestion = body["suggestion"]
    assert isinstance(suggestion, dict) and sorted(suggestion) == ["confidence", "species"]
    confidence = suggestion["confidence"]
    assert isinstance(confidence, int | float) and not isinstance(confidence, bool)
    assert 0.9 <= confidence <= 1
    assert suggestion["species"] in ("cat", "dog")
    return str(suggestion["species"])


def answers(client: TestClient, rows: list[dict[str, str]]) -> dict[str, str | None]:
    """The species that the API suggests for each photo, or None."""
    found: dict[str, str | None] = {}
    for row in rows:
        response = ask(client, (GATE / "test" / row["file"]).read_bytes())
        assert response.status_code == 200, row["file"]
        found[row["file"]] = species_of(response.json())
    return found


@pytest.fixture
def real(monkeypatch: pytest.MonkeyPatch) -> None:
    if not (MODEL_FILE.exists() and ONNX_FILE.exists()):
        pytest.skip("The real species weights file or the DINOv2 ONNX file is missing.")
    loaded = species.load(species.DEFAULT_MANIFEST, MODEL_FILE, ONNX_FILE)
    assert loaded is not None
    monkeypatch.setattr(species, "MODEL", loaded)


def test_the_held_out_photos_and_their_licences() -> None:
    rows = catalog()
    test = [row for row in rows if row["set"] == "test"]
    fit = [row for row in rows if row["set"] == "fit"]
    assert len([row for row in test if row["label"] == "other"]) >= 20
    files = sorted(path.name for path in (GATE / "test").iterdir())
    assert files == sorted(row["file"] for row in test)
    for row in test:
        data = (GATE / "test" / row["file"]).read_bytes()
        assert hashlib.sha256(data).hexdigest() == row["sha256"], row["file"]
        assert row["licence"] in LICENCES and row["author"] and row["source"], row["file"]
        has_url = row["licence_url"].startswith("http")
        assert row["licence"] == "Public domain" or has_url, row["file"]
    # Each held-out photo is a different photo: no copy under a new file name.
    assert len({r["title"] for r in test}) == len({r["sha256"] for r in test}) == len(test)
    assert not {r["title"] for r in test} & {r["title"] for r in fit}
    assert not {r["sha256"] for r in test} & {r["sha256"] for r in fit}


def test_at_most_one_other_photo_gets_a_suggestion(client: TestClient, real: None) -> None:
    test = [row for row in catalog() if row["set"] == "test"]
    found = answers(client, test)
    others = [row["file"] for row in test if row["label"] == "other"]
    suggested = [name for name in others if found[name]]
    print(f"held-out other: {len(others)}, suggested: {len(suggested)} {suggested}")
    assert len(suggested) <= 1
    assert [found[r["file"]] for r in test if r["label"] != "other"] == [
        r["label"] for r in test if r["label"] != "other"
    ]
    manifest = json.loads(species.DEFAULT_MANIFEST.read_text(encoding="utf-8"))["gate"]
    assert manifest["held_out_other"] == {"n": len(others), "suggested": len(suggested)}
    table = results_table()
    assert sorted(table) == sorted(found)
    for row in test:
        label, _, _, said, title, author, licence = table[row["file"]]
        assert [label, said] == [row["label"], "yes" if found[row["file"]] else "no"], row["file"]
        assert title.startswith(f"[{row['title'].removeprefix('File:')}]("), row["file"]
        name = re.sub(r"^\[(.*)\]\(.*\)$", r"\1", licence)
        assert [author, name] == [row["author"], row["licence"]], row["file"]
    text = RESULTS.read_text(encoding="utf-8")
    count = f"**{len(suggested)} of the {len(others)} held-out photos that are not cats or dogs"
    assert count in text
