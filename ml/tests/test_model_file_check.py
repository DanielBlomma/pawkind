"""B-70: the app uses only the photo model file that agrees with manifest.json.

Each test makes a synthetic model file and manifest in a temporary folder.
"""

import json
import re

import numpy as np
import pytest

from photo_model import (
    MODEL_FILE,
    MODEL_VERSION,
    ModelFileError,
    load_model,
    photo_model,
    predict_from_file,
    results_table,
    save_model,
    sha256_of,
    write_manifest,
)


def checked_model(folder, version=None):
    """Fit a model on synthetic rows, save it and write the manifest. Return (model, x, path)."""
    r = np.random.default_rng(7)
    x = r.normal(size=(200, 12))
    y = x @ r.normal(size=12) * 4 + 40 + r.normal(0, 2, 200)
    model = photo_model(3.0).fit(x, y)
    path = save_model(model, folder)
    if version:
        weights = json.loads(path.read_text()) | {"version": version}
        path.write_text(json.dumps(weights, sort_keys=True) + "\n")
    write_manifest(folder, path, results_table(y, {"p": model.predict(x)}), {})
    return model, x, path


def test_k1_a_file_that_agrees_with_the_manifest_gives_the_predictions_of_the_model(tmp_path):
    model, x, path = checked_model(tmp_path)
    assert load_model(path) == json.loads(path.read_text())
    assert predict_from_file(path, x) == pytest.approx(model.predict(x), abs=1e-9)


def test_k2_a_missing_model_file_gives_an_error_that_names_the_file(tmp_path):
    _, x, path = checked_model(tmp_path)
    path.unlink()
    with pytest.raises(ModelFileError, match=re.escape(f"{MODEL_FILE} is missing")):
        load_model(path)
    with pytest.raises(ModelFileError, match=re.escape(f"{MODEL_FILE} is missing")):
        predict_from_file(path, x)


def test_k3_one_changed_byte_gives_an_error_with_the_expected_and_the_actual_sha256(tmp_path):
    _, x, path = checked_model(tmp_path)
    expected = sha256_of(path)
    data = bytearray(path.read_bytes())
    start = data.index(b'"intercept": ')
    digit = next(i for i in range(start, len(data)) if chr(data[i]).isdigit())
    data[digit] = ord("8") if data[digit] != ord("8") else ord("9")
    path.write_bytes(bytes(data))
    json.loads(path.read_text())  # The file is still valid JSON: only the hash finds the change.
    actual = sha256_of(path)
    message = f"{MODEL_FILE}: expected SHA-256 {expected}, actual {actual}"
    for load in (lambda: load_model(path), lambda: predict_from_file(path, x)):
        with pytest.raises(ModelFileError, match=message):
            load()


def test_k4_a_model_file_with_another_version_gives_an_error(tmp_path):
    _, x, path = checked_model(tmp_path, version="9.9.9")
    manifest = json.loads((tmp_path / "manifest.json").read_text())
    assert manifest["sha256"] == sha256_of(path) and manifest["version"] == MODEL_VERSION
    message = f"{MODEL_FILE}: expected version {MODEL_VERSION}, actual 9.9.9"
    for load in (lambda: load_model(path), lambda: predict_from_file(path, x)):
        with pytest.raises(ModelFileError, match=message):
            load()


def test_a_missing_manifest_gives_an_error_that_names_the_manifest(tmp_path):
    with pytest.raises(ModelFileError, match="manifest.json is missing"):
        load_model(tmp_path / MODEL_FILE)


def test_another_file_name_than_the_manifest_gives_an_error(tmp_path):
    _, x, path = checked_model(tmp_path)
    other = path.with_name("photo-ridge-0.9.0.weights.json")
    other.write_bytes(path.read_bytes())
    with pytest.raises(ModelFileError, match=f"expected the file {MODEL_FILE}"):
        predict_from_file(other, x)
