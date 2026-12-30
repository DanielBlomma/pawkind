"""B-222 criterion 3 (tester): the held-out numbers in the report are those of the gate.

The first test reads only files of the repo. The other two calculate the numbers again from the
held-out photos. They need the pinned DINOv2 ONNX file in ml/data/pretrained and the species model
file in ml/models. Without them, they skip (as in CI).
"""

import json
import re
from pathlib import Path

import numpy as np
import pytest

from photo_model import PRETRAINED, embed, sha256_of
from species_gate import CATALOG, GATE_FILE, MIN_CONFIDENCE, read_catalog
from species_model import MODEL_FILE
from species_predict import cat_probability

ROOT = Path(__file__).resolve().parents[2]
PHOTOS = ROOT / "ml/species-gate"
MODELS = ROOT / "ml/models"
ONNX = ROOT / "ml/data/pretrained/dinov2-small.onnx"
GATE = json.loads((MODELS / GATE_FILE).read_text("utf-8"))
REPORT = " ".join((ROOT / "ml/notebooks/results-species-gate.md").read_text("utf-8").split())
# file: (label, gate probability, species confidence, suggestion)
TABLE = {
    file: (label, float(gate), float(confidence), said)
    for file, label, gate, confidence, said in re.findall(
        r"\| `([^`]+)` \| (\w+) \| ([\d.]+) \| ([\d.]+) \| (yes|no) \|", REPORT
    )
}
ROUNDED = 0.0001  # The report gives four decimals.


@pytest.fixture(scope="module")
def embeddings() -> np.ndarray:
    if not ONNX.is_file() or sha256_of(ONNX) != PRETRAINED["sha256"]:
        pytest.skip("no pinned ONNX file")
    return embed([PHOTOS / "test" / file for file in TABLE], ONNX)


def test_the_suggestions_and_the_text_follow_from_the_numbers_of_the_table() -> None:
    catalog = read_catalog(PHOTOS / CATALOG)
    assert set(TABLE) == set(catalog.index[catalog["set"] == "test"])
    for file, (_, gate, confidence, said) in TABLE.items():
        suggestion = gate >= GATE["threshold"] and confidence >= MIN_CONFIDENCE
        assert said == ("yes" if suggestion else "no"), file

    others = [row for row in TABLE.values() if row[0] == "other"]
    assert f"the highest gate probability is {max(row[1] for row in others):.4f}." in REPORT
    confident = sum(row[2] >= MIN_CONFIDENCE for row in others)
    assert f"Without the gate, {confident} of them had a species confidence" in REPORT


def test_the_gate_values_in_the_table_are_those_of_the_gate_file(embeddings: np.ndarray) -> None:
    report = np.array([row[1] for row in TABLE.values()])
    np.testing.assert_allclose(report, cat_probability(GATE, embeddings), rtol=0, atol=ROUNDED)


def test_the_species_confidences_in_the_table_are_those_of_the_model(
    embeddings: np.ndarray,
) -> None:
    if not (MODELS / MODEL_FILE).is_file():
        pytest.skip("no species model file")
    p = cat_probability(json.loads((MODELS / MODEL_FILE).read_text("utf-8")), embeddings)
    report = np.array([row[2] for row in TABLE.values()])
    np.testing.assert_allclose(report, np.maximum(p, 1 - p), rtol=0, atol=ROUNDED)
