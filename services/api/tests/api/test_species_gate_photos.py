"""B-173: with the real files, POST /species/suggestion gives no suggestion for a car or a sofa.

The photos are the held-out photos of ml/species-gate/test (README.md and photos.csv there give
the licences). The test needs the species weights file in ml/models (or SPECIES_MODEL_PATH) and
the pinned DINOv2 ONNX file in ml/data/pretrained (or SPECIES_ONNX_PATH). Without them, the tests
skip (as in CI).
"""

import os
from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import species
from tests.api.test_species_suggestion import NONE, ask

ROOT = Path(__file__).resolve().parents[4]
PHOTOS = ROOT / "ml" / "species-gate" / "test"
MODEL_FILE = (
    os.environ.get("SPECIES_MODEL_PATH") or ROOT / "ml/models/species-logreg-1.0.0.weights.json"
)
ONNX_FILE = os.environ.get("SPECIES_ONNX_PATH") or ROOT / "ml/data/pretrained/dinov2-small.onnx"


@pytest.fixture(scope="module")
def real_model() -> species.Model:
    if not (Path(MODEL_FILE).exists() and Path(ONNX_FILE).exists()):
        pytest.skip("The real species weights file or the DINOv2 ONNX file is missing.")
    loaded = species.load(species.DEFAULT_MANIFEST, Path(MODEL_FILE), Path(ONNX_FILE))
    assert loaded is not None
    return loaded


@pytest.fixture
def real(real_model: species.Model, monkeypatch: pytest.MonkeyPatch) -> Iterator[species.Model]:
    monkeypatch.setattr(species, "MODEL", real_model)
    yield real_model


@pytest.mark.parametrize("name", ["car-corolla.jpg", "sofa.jpg"])
def test_a_photo_with_no_cat_or_dog_gives_no_suggestion(
    client: TestClient, real: species.Model, name: str
) -> None:
    response = ask(client, (PHOTOS / name).read_bytes())
    assert (response.status_code, response.json()) == (200, NONE)


@pytest.mark.parametrize(("name", "expected"), [("cat.jpg", "cat"), ("dog.jpg", "dog")])
def test_a_clear_cat_or_dog_photo_gives_its_type(
    client: TestClient, real: species.Model, name: str, expected: str
) -> None:
    response = ask(client, (PHOTOS / name).read_bytes())
    assert response.status_code == 200
    assert response.json()["suggestion"]["species"] == expected
