"""B-144: POST /species/suggestion gives cat or dog for one photo, or no suggestion.

The tests use the small test model of test_species_model.py or a fake suggest(), not the real files.
test_species_gate_photos.py tests the real files.
"""

import io
from pathlib import Path
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from PIL import Image

from app import species
from app.species import Suggestion
from app.species.routes import MIN_CONFIDENCE
from tests.api.test_species_model import BLUE, RED, TEST_WEIGHTS, YELLOW, photo, write

# The test model gives cat for red and dog for blue. Its gate refuses yellow.
NONE = {"suggestion": None}


def ask(client: TestClient, data: bytes, headers: dict[str, str] | None = None) -> Response:
    files = {"file": ("photo.jpg", data, "image/jpeg")}
    return client.post("/species/suggestion", files=files, headers=headers)


def fake(monkeypatch: pytest.MonkeyPatch, result: Suggestion | None) -> Mock:
    found = Mock(return_value=result)
    monkeypatch.setattr(species, "suggest", found)
    return found


@pytest.fixture
def model(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> species.Model:
    loaded = species.load(write(tmp_path, TEST_WEIGHTS))
    assert loaded is not None
    monkeypatch.setattr(species, "MODEL", loaded)
    return loaded


@pytest.mark.parametrize(("colour", "expected"), [(RED, "cat"), (BLUE, "dog")])
def test_a_clear_photo_gives_its_type_with_the_confidence(
    client: TestClient, model: species.Model, colour: tuple[int, int, int], expected: str
) -> None:
    response = ask(client, photo(colour))
    assert response.status_code == 200
    suggestion = response.json()["suggestion"]
    assert suggestion["species"] == expected
    assert MIN_CONFIDENCE <= suggestion["confidence"] <= 1


def test_a_photo_that_the_gate_refuses_gives_no_suggestion(
    client: TestClient, model: species.Model
) -> None:
    """B-173: the weights give yellow cat 0.98, but the gate says that it is not a cat or a dog."""
    response = ask(client, photo(YELLOW))
    assert (response.status_code, response.json()) == (200, NONE)


def test_the_limit_is_0_90() -> None:
    assert MIN_CONFIDENCE == 0.90


@pytest.mark.parametrize(
    ("confidence", "expected"),
    [
        (0.5, NONE),
        (0.8999, NONE),
        (0.90, {"suggestion": {"species": "dog", "confidence": 0.90}}),
        (0.97, {"suggestion": {"species": "dog", "confidence": 0.97}}),
    ],
)
def test_below_the_limit_there_is_no_suggestion(
    client: TestClient, monkeypatch: pytest.MonkeyPatch, confidence: float, expected: object
) -> None:
    fake(monkeypatch, Suggestion("dog", confidence))
    response = ask(client, photo(BLUE))
    assert (response.status_code, response.json()) == (200, expected)


def test_no_model_gives_no_suggestion(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(species, "MODEL", None)
    response = ask(client, photo(RED))
    assert (response.status_code, response.json()) == (200, NONE)


def test_a_model_that_fails_gives_no_suggestion(
    client: TestClient, model: species.Model, monkeypatch: pytest.MonkeyPatch
) -> None:
    session = Mock(run=Mock(side_effect=RuntimeError("The model failed")))
    monkeypatch.setattr(species, "MODEL", species.Model(model.weights, session, model.gate))
    response = ask(client, photo(RED))
    assert (response.status_code, response.json()) == (200, NONE)
    session.run.assert_called_once()


def png(colour: tuple[int, int, int]) -> bytes:
    data = io.BytesIO()
    Image.new("RGB", (320, 240), colour).save(data, format="PNG")
    return data.getvalue()


RED_PNG = png(RED)
END = RED_PNG[-12:]  # The IEND chunk.
BAD_END = END[:-1] + b"\x00"  # An IEND chunk with a wrong CRC.
BROKEN = {
    "a JPEG cut in half": photo(RED)[: len(photo(RED)) // 2],
    "a PNG without its last byte": RED_PNG[:-1],
    "a PNG without its IEND": RED_PNG[:-12],
    "a PNG without its last 100 bytes": RED_PNG[:-100],
    "a PNG with a second IEND": RED_PNG + END,
    "a PNG with a bad IEND and a second IEND": RED_PNG[:-12] + BAD_END + END,
}


@pytest.mark.parametrize("case", sorted(BROKEN))
def test_a_broken_photo_gives_no_suggestion(
    client: TestClient, model: species.Model, case: str
) -> None:
    assert ask(client, photo(RED)).json()["suggestion"]["species"] == "cat"
    assert ask(client, RED_PNG).json()["suggestion"]["species"] == "cat"
    response = ask(client, BROKEN[case])
    assert (response.status_code, response.json()) == (200, NONE)
