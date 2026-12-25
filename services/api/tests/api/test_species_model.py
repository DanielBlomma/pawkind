"""B-144: the API suggests cat or dog only when the files agree with the manifest.

The tests use a small test model (species/tiny-dinov2.onnx, TEST_WEIGHTS and TEST_GATE), not the
real files. B-173 added the gate file.
"""

import hashlib
import importlib.util
import io
import json
import shutil
import threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any
from unittest.mock import Mock

import numpy as np
import pytest
from PIL import Image

from app import species
from app.species import Suggestion, predict

API = Path(__file__).resolve().parents[2]
ML_PREDICT = API.parents[1] / "ml" / "notebooks" / "species_predict.py"
TINY_ONNX = Path(__file__).parent / "species" / "tiny-dinov2.onnx"
# The tiny model gives the normalized mean of each colour: red gives cat, blue gives dog.
TEST_WEIGHTS: dict[str, Any] = {
    "version": "1.0.0",
    "classes": ["dog", "cat"],
    "mean": [0.0, 0.0, 0.0],
    "scale": [1.0, 1.0, 1.0],
    "coef": [1.0, 0.0, -1.0],
    "intercept": 0.0,
}
# The gate refuses a photo with much green: red and blue pass (p 0.88), yellow does not (p 0.08).
TEST_GATE: dict[str, Any] = {
    "version": "1.0.0",
    "mean": [0.0, 0.0, 0.0],
    "scale": [1.0, 1.0, 1.0],
    "coef": [0.0, -1.0, 0.0],
    "intercept": 0.0,
    "threshold": 0.8,
}
GATE_FILE = "species-test-gate.json"
RED, BLUE, YELLOW = (255, 0, 0), (0, 0, 255), (255, 255, 0)
NO_RESULT = "No species suggestion for the photo"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write(
    folder: Path, weights: dict[str, Any], version: str = "1.0.0", gate: dict[str, Any] = TEST_GATE
) -> Path:
    """Write the weights, the gate, the tiny ONNX file and a manifest with their SHA-256 values."""
    path = folder / "species-test.weights.json"
    path.write_text(json.dumps(weights), encoding="utf-8")
    (folder / GATE_FILE).write_text(json.dumps(gate), encoding="utf-8")
    shutil.copy(TINY_ONNX, folder / species.ONNX_FILE)
    manifest = {
        "version": version,
        "file": path.name,
        "sha256": sha256(path),
        "pretrained": {"sha256": sha256(TINY_ONNX)},
        "gate": {
            "version": "1.0.0",
            "file": GATE_FILE,
            "sha256": sha256(folder / GATE_FILE),
            "threshold": 0.8,
        },
    }
    (folder / species.MANIFEST).write_text(json.dumps(manifest), encoding="utf-8")
    return folder / species.MANIFEST


def photo(colour: tuple[int, int, int], size: tuple[int, int] = (320, 240)) -> bytes:
    data = io.BytesIO()
    Image.new("RGB", size, colour).save(data, format="JPEG")
    return data.getvalue()


def use(monkeypatch: pytest.MonkeyPatch, model: species.Model, weights: dict[str, Any]) -> None:
    """Use the session of the model with other weights."""
    monkeypatch.setattr(species, "MODEL", species.Model(weights, model.session, model.gate))


@pytest.fixture
def model(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> species.Model:
    loaded = species.load(write(tmp_path, TEST_WEIGHTS))
    assert loaded is not None
    monkeypatch.setattr(species, "MODEL", loaded)
    return loaded


def test_the_api_copy_of_the_prediction_is_the_ml_file() -> None:
    assert (API / "app" / "species" / "predict.py").read_bytes() == ML_PREDICT.read_bytes()


def test_the_api_and_the_notebook_give_the_same_probability() -> None:
    spec = importlib.util.spec_from_file_location("ml_species_predict", ML_PREDICT)
    assert spec is not None and spec.loader is not None
    ml = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ml)
    rng = np.random.default_rng(2024)
    weights = {
        "mean": rng.normal(size=384).tolist(),
        "scale": rng.uniform(0.5, 2, size=384).tolist(),
        "coef": rng.normal(scale=0.05, size=384).tolist(),
        "intercept": 0.3,
    }
    x = rng.normal(size=(5, 384))

    api_p, ml_p = predict.cat_probability(weights, x), ml.cat_probability(weights, x)
    assert np.array_equal(api_p, ml_p)
    assert ((api_p > 0) & (api_p < 1)).all() and len(set(api_p.round(6))) == 5


def test_a_cat_photo_gives_cat(model: species.Model, caplog: pytest.LogCaptureFixture) -> None:
    result = species.suggest(photo((255, 0, 0)))

    assert result is not None and result.species == "cat"
    assert result.confidence == pytest.approx(1 / (1 + np.exp(-(2.2489 + 1.8044))), abs=1e-3)
    assert caplog.records == []


def test_a_dog_photo_gives_dog(model: species.Model) -> None:
    result = species.suggest(photo((0, 0, 255), size=(240, 320)))

    assert result is not None and result.species == "dog"
    assert result.confidence == pytest.approx(1 / (1 + np.exp(-(2.1179 + 2.6400))), abs=1e-3)


def test_the_embedding_is_the_notebook_embedding(model: species.Model) -> None:
    """The resize, the crop and the normalization of pixels: a red photo gives the red values."""
    x = predict.cls_embedding(model.session, predict.pixels(io.BytesIO(photo((255, 0, 0))))[None])

    assert x.dtype == np.float64 and x.shape == (1, 3)
    assert x[0] == pytest.approx([2.2489, -2.0357, -1.8044], abs=0.02)


def test_a_tie_gives_cat_with_half_confidence(
    model: species.Model, monkeypatch: pytest.MonkeyPatch
) -> None:
    use(monkeypatch, model, {**TEST_WEIGHTS, "coef": [0.0, 0.0, 0.0]})

    assert species.suggest(photo((255, 0, 0))) == Suggestion("cat", 0.5)


def test_the_settings_give_the_paths(monkeypatch: pytest.MonkeyPatch) -> None:
    for name in ("SPECIES_MANIFEST_PATH", "SPECIES_MODEL_PATH", "SPECIES_ONNX_PATH"):
        monkeypatch.delenv(name, raising=False)
    ml_manifest = API.parents[1] / "ml" / "models" / species.MANIFEST
    assert species.paths() == (ml_manifest, None, None)

    monkeypatch.setenv("SPECIES_MANIFEST_PATH", "/models/m.json")
    monkeypatch.setenv("SPECIES_MODEL_PATH", "/models/w.json")
    monkeypatch.setenv("SPECIES_ONNX_PATH", "/models/d.onnx")
    expected = (Path("/models/m.json"), Path("/models/w.json"), Path("/models/d.onnx"))
    assert species.paths() == expected


def test_files_in_other_folders_load(tmp_path: Path) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    other = tmp_path / "other"
    other.mkdir()
    for name in ("species-test.weights.json", species.ONNX_FILE):
        (tmp_path / name).rename(other / name)

    loaded = species.load(manifest, other / "species-test.weights.json", other / species.ONNX_FILE)
    assert loaded is not None and loaded.weights == TEST_WEIGHTS and loaded.gate == TEST_GATE


def no_model(manifest: Path, caplog: pytest.LogCaptureFixture, words: str) -> None:
    assert species.load(manifest) is None
    [record] = caplog.records
    assert record.levelname == "WARNING"
    assert "No species model" in record.getMessage()
    assert words in record.getMessage()


def test_a_missing_manifest_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    no_model(tmp_path / species.MANIFEST, caplog, species.MANIFEST)


def test_a_missing_weights_file_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    (tmp_path / "species-test.weights.json").unlink()

    no_model(manifest, caplog, "species-test.weights.json")


def test_a_missing_onnx_file_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    (tmp_path / species.ONNX_FILE).unlink()

    no_model(manifest, caplog, species.ONNX_FILE)


def test_a_changed_weights_file_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    changed = {**TEST_WEIGHTS, "intercept": 9.0}
    (tmp_path / "species-test.weights.json").write_text(json.dumps(changed), encoding="utf-8")

    no_model(manifest, caplog, "SHA-256")


def test_a_changed_onnx_file_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    with (tmp_path / species.ONNX_FILE).open("ab") as onnx:
        onnx.write(b"\0")

    no_model(manifest, caplog, "SHA-256")


def test_a_wrong_version_gives_no_model(tmp_path: Path, caplog: pytest.LogCaptureFixture) -> None:
    no_model(write(tmp_path, TEST_WEIGHTS, version="2.0.0"), caplog, "version")


def test_an_onnx_file_that_onnxruntime_refuses_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    (tmp_path / species.ONNX_FILE).write_bytes(b"not onnx")
    data = json.loads(manifest.read_text(encoding="utf-8"))
    data["pretrained"]["sha256"] = hashlib.sha256(b"not onnx").hexdigest()
    manifest.write_text(json.dumps(data), encoding="utf-8")

    assert species.load(manifest) is None
    [record] = caplog.records
    assert "No species model" in record.getMessage()


def test_with_no_model_there_is_no_suggestion(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(species, "MODEL", None)

    assert species.suggest(photo((255, 0, 0))) is None


@pytest.mark.parametrize("data", [b"", b"not a photo", photo((255, 0, 0))[:200]])
def test_a_broken_photo_gives_no_suggestion(
    data: bytes, model: species.Model, caplog: pytest.LogCaptureFixture
) -> None:
    assert species.suggest(data) is None
    [record] = caplog.records
    assert record.levelname == "WARNING" and NO_RESULT in record.getMessage()


def test_weights_of_another_size_give_no_suggestion(
    model: species.Model, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    use(monkeypatch, model, {**TEST_WEIGHTS, "coef": [1.0] * 384})

    assert species.suggest(photo((255, 0, 0))) is None
    [record] = caplog.records
    assert NO_RESULT in record.getMessage()


@pytest.mark.filterwarnings("ignore:divide by zero:RuntimeWarning")
@pytest.mark.filterwarnings("ignore:invalid value:RuntimeWarning")
def test_a_nan_probability_gives_no_suggestion(
    model: species.Model, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    use(monkeypatch, model, {**TEST_WEIGHTS, "scale": [0.0] * 3})

    assert species.suggest(photo(RED)) is None
    [record] = caplog.records
    assert NO_RESULT in record.getMessage() and "nan" in record.getMessage()


def test_a_photo_too_large_to_resize_gives_no_suggestion(
    model: species.Model, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    """A 16,384 x 1 photo is small, but its resize would have 4,194,304 x 256 pixels."""
    original = Image.Image.resize
    resize = Mock(side_effect=AssertionError("resize must not run for this photo"))
    monkeypatch.setattr(Image.Image, "resize", resize)
    data = io.BytesIO()
    Image.new("RGB", (16_384, 1), (255, 0, 0)).save(data, format="PNG")

    assert species.suggest(data.getvalue()) is None
    resize.assert_not_called()
    [record] = caplog.records
    assert NO_RESULT in record.getMessage() and "too large" in record.getMessage()
    monkeypatch.setattr(Image.Image, "resize", original)
    assert species.suggest(photo((255, 0, 0))) is not None


def test_a_photo_above_the_limit_of_the_suggestion_is_not_decoded(
    model: species.Model, caplog: pytest.LogCaptureFixture
) -> None:
    """B-166: the form sends 640 px. The largest photo gives a type, and a larger one does not."""
    assert species.suggest(photo(RED, size=(2000, species.MAX_PIXELS // 2000))) is not None
    assert caplog.records == []
    assert species.suggest(photo(RED, size=(2000, species.MAX_PIXELS // 2000 + 1))) is None
    [record] = caplog.records
    assert "too large" in record.getMessage()


def test_a_second_photo_at_the_same_time_gives_no_suggestion(
    model: species.Model, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    """B-166: only one photo at a time is in memory, and the second request does not wait."""
    decode_started, decode_can_end = threading.Event(), threading.Event()

    def paused(*args: Any) -> np.ndarray:
        decode_started.set()
        assert decode_can_end.wait(10)
        return predict.pixels(*args)

    monkeypatch.setattr(species, "pixels", paused)
    with ThreadPoolExecutor(1) as pool:
        first = pool.submit(species.suggest, photo(RED))
        try:
            assert decode_started.wait(10)
            assert species.suggest(photo(RED)) is None
        finally:
            decode_can_end.set()
        found = first.result(10)

    assert found is not None and found.species == "cat"
    [record] = caplog.records
    assert NO_RESULT in record.getMessage() and "another photo" in record.getMessage()


def test_a_broken_photo_does_not_stop_the_next_photo(model: species.Model) -> None:
    assert species.suggest(b"not a photo") is None
    assert species.suggest(photo(RED)) is not None


def change_manifest(manifest: Path, **gate: Any) -> None:
    data = json.loads(manifest.read_text(encoding="utf-8"))
    data["gate"] = {**data["gate"], **gate}
    manifest.write_text(json.dumps(data), encoding="utf-8")


def test_a_manifest_with_no_gate_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    data = json.loads(manifest.read_text(encoding="utf-8"))
    del data["gate"]
    manifest.write_text(json.dumps(data), encoding="utf-8")

    no_model(manifest, caplog, "gate")


def test_a_missing_gate_file_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    (tmp_path / GATE_FILE).unlink()

    no_model(manifest, caplog, GATE_FILE)


def test_a_changed_gate_file_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    manifest = write(tmp_path, TEST_WEIGHTS)
    changed = {**TEST_GATE, "intercept": 9.0}
    (tmp_path / GATE_FILE).write_text(json.dumps(changed), encoding="utf-8")

    no_model(manifest, caplog, "SHA-256")


@pytest.mark.parametrize(
    ("key", "value"), [("version", "2.0.0"), ("threshold", 0.5), ("threshold", False)]
)
def test_a_gate_that_disagrees_with_the_manifest_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture, key: str, value: object
) -> None:
    gate = {**TEST_GATE, "threshold": 0} if value is False else TEST_GATE
    manifest = write(tmp_path, TEST_WEIGHTS, gate=gate)
    change_manifest(manifest, **{key: value})

    no_model(manifest, caplog, f"{key} {gate[key]!r} of the species gate file")


def test_a_photo_that_the_gate_refuses_gives_no_suggestion(
    model: species.Model, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    """Yellow is a clear cat for the weights (0.98), but the gate refuses it."""
    no_gate = {**TEST_GATE, "threshold": 0.0}
    monkeypatch.setattr(species, "MODEL", species.Model(model.weights, model.session, no_gate))
    found = species.suggest(photo(YELLOW))
    assert found is not None and found.species == "cat"
    assert found.confidence == pytest.approx(0.98, abs=0.01)

    monkeypatch.setattr(species, "MODEL", model)
    assert species.suggest(photo(YELLOW)) is None
    assert species.suggest(photo(RED)) is not None
    assert caplog.records == []


def test_a_gate_of_another_size_gives_no_suggestion(
    model: species.Model, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    gate = {**TEST_GATE, "coef": [1.0] * 384}
    monkeypatch.setattr(species, "MODEL", species.Model(model.weights, model.session, gate))

    assert species.suggest(photo(RED)) is None
    [record] = caplog.records
    assert NO_RESULT in record.getMessage()


BAD_GATES: dict[str, dict[str, Any]] = {
    "no version": {"version": None},
    "an empty version": {"version": ""},
    "a number version": {"version": 1},
    "no threshold": {"threshold": None},
    "a false threshold": {"threshold": False},
    "a text threshold": {"threshold": "0.8"},
    "a threshold above 1": {"threshold": 1.5},
    "no intercept": {"intercept": None},
    "a true intercept": {"intercept": True},
    "no coef": {"coef": None},
    "an empty coef": {"coef": []},
    "a text in the coef": {"coef": [0.0, "1", 0.0]},
    "a mean of another size": {"mean": [0.0, 0.0]},
    "vectors of another size than the model": {k: [1.0] * 4 for k in ("mean", "scale", "coef")},
    "a scale of 0": {"scale": [1.0, 1.0, 0.0]},
    "a negative scale": {"scale": [-1e-8, 1.0, 1.0]},
}


@pytest.mark.parametrize("case", sorted(BAD_GATES))
def test_a_gate_file_with_a_missing_or_invalid_value_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture, case: str
) -> None:
    gate = {**TEST_GATE, **BAD_GATES[case]}
    no_model(write(tmp_path, TEST_WEIGHTS, gate=gate), caplog, "missing or invalid value")


def test_a_gate_file_with_no_key_gives_no_model(
    tmp_path: Path, caplog: pytest.LogCaptureFixture
) -> None:
    gate = {key: value for key, value in TEST_GATE.items() if key != "scale"}
    no_model(write(tmp_path, TEST_WEIGHTS, gate=gate), caplog, "missing or invalid value")
