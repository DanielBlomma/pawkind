"""B-222 criterion 3 (tester): the held-out numbers in the report are those of the gate.

The first test reads only files of the repo. The other tests calculate the numbers again from the
held-out photos, with four decimals as notebook 06 does. They need the pinned DINOv2 ONNX file in
ml/data/pretrained and the species model file in ml/models. Without them, they skip (as in CI).
"""

import json
import re
from pathlib import Path

import numpy as np
import pytest

from photo_model import PRETRAINED, embed, sha256_of
from species_gate import CATALOG, GATE_FILE, MIN_CONFIDENCE, read_catalog
from species_model import MODEL_FILE
from species_predict import cat_or_dog, cat_probability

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


@pytest.fixture(scope="module")
def embeddings() -> np.ndarray:
    if not ONNX.is_file() or sha256_of(ONNX) != PRETRAINED["sha256"]:
        pytest.skip("no pinned ONNX file")
    return embed([PHOTOS / "test" / file for file in TABLE], ONNX)


@pytest.fixture(scope="module")
def confidence(embeddings: np.ndarray) -> np.ndarray:
    if not (MODELS / MODEL_FILE).is_file():
        pytest.skip("no species model file")
    p = cat_probability(json.loads((MODELS / MODEL_FILE).read_text("utf-8")), embeddings)
    return np.maximum(p, 1 - p)


def column(number: int) -> list:
    return [row[number] for row in TABLE.values()]


def test_the_table_has_each_held_out_photo_and_the_text_gives_its_highest_value() -> None:
    catalog = read_catalog(PHOTOS / CATALOG)
    assert set(TABLE) == set(catalog.index[catalog["set"] == "test"])
    highest = max(gate for label, gate, _, _ in TABLE.values() if label == "other")
    assert f"the highest gate probability is {highest:.4f}." in REPORT


def test_the_gate_values_in_the_table_are_those_of_the_gate_file(embeddings: np.ndarray) -> None:
    assert column(1) == cat_probability(GATE, embeddings).round(4).tolist()


def test_the_species_confidences_in_the_table_are_those_of_the_model(
    confidence: np.ndarray,
) -> None:
    assert column(2) == confidence.round(4).tolist()


def test_the_suggestions_are_those_of_the_values_before_the_round(
    embeddings: np.ndarray, confidence: np.ndarray
) -> None:
    confident = confidence >= MIN_CONFIDENCE
    suggestion = cat_or_dog(GATE, embeddings) & confident
    assert column(3) == np.where(suggestion, "yes", "no").tolist()
    others = int(confident[np.array(column(0)) == "other"].sum())
    assert f"Without the gate, {others} of them had a species confidence" in REPORT
