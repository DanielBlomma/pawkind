"""B-70 (tester): the cases that test_model_file_check.py does not have.

Each test makes a synthetic model file and manifest.json in a temporary folder.
"""

import hashlib
import json
import re

import numpy as np
import pytest
from photo_notebook_data import predict_file

from photo_model import (
    MODEL_VERSION,
    ModelFileError,
    photo_model,
    predict_from_file,
    results_table,
    save_model,
    write_manifest,
)


def checked_model(folder):
    """Save a model fitted on synthetic rows and write its manifest. Return (x, path)."""
    r = np.random.default_rng(70)
    x = r.normal(size=(60, 8))
    y = x @ r.normal(size=8) * 3 + 40
    model = photo_model(1.0).fit(x, y)
    path = save_model(model, folder)
    write_manifest(folder, path, results_table(y, {"p": model.predict(x)}), {})
    return x, path


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def change_one_byte(path, where):
    """Change one byte and keep valid JSON: a digit in the middle, or the last newline."""
    data = bytearray(path.read_bytes())
    if where == "end":
        assert data[-1:] == b"\n"
        data[-1] = ord(" ")
    else:
        i = next(i for i in range(len(data) // 2, len(data)) if chr(data[i]).isdigit())
        data[i] = ord("1") if data[i] != ord("1") else ord("2")
    path.write_bytes(bytes(data))
    json.loads(path.read_text())


@pytest.mark.parametrize("where", ["middle", "end"])
def test_k3_one_changed_byte_names_the_file_and_the_expected_and_actual_sha256(tmp_path, where):
    x, path = checked_model(tmp_path)
    expected = sha(path)
    change_one_byte(path, where)
    actual = sha(path)
    assert actual != expected
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, x)
    assert str(error.value) == f"{path}: expected SHA-256 {expected}, actual {actual}"


def test_k4_a_manifest_with_another_version_names_both_versions(tmp_path):
    x, path = checked_model(tmp_path)
    manifest = tmp_path / "manifest.json"
    manifest.write_text(json.dumps(json.loads(manifest.read_text()) | {"version": "2.0.0"}))
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, x)
    assert str(error.value) == f"{path}: expected version 2.0.0, actual {MODEL_VERSION}"


def test_k5_the_notebook_test_helper_refuses_a_changed_model_file(tmp_path):
    x, path = checked_model(tmp_path)
    change_one_byte(path, "middle")
    with pytest.raises(ModelFileError, match="expected SHA-256"):
        predict_file(path, x)


@pytest.mark.parametrize("field", ["file", "sha256", "version"])
def test_a_manifest_with_no_field_gives_a_model_file_error(tmp_path, field):
    x, path = checked_model(tmp_path)
    manifest = tmp_path / "manifest.json"
    content = json.loads(manifest.read_text())
    del content[field]
    manifest.write_text(json.dumps(content))
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, x)
    assert str(manifest) in str(error.value)
    assert re.search(rf"missing field \W?{field}\b", str(error.value))


@pytest.mark.parametrize("text", ["", "{not json"])
def test_a_manifest_that_is_not_json_gives_a_model_file_error(tmp_path, text):
    x, path = checked_model(tmp_path)
    manifest = tmp_path / "manifest.json"
    manifest.write_text(text)
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, x)
    assert str(manifest) in str(error.value) and "invalid JSON" in str(error.value)


@pytest.mark.parametrize("data", [b"[]", b"\xff"])
def test_a_manifest_that_is_not_a_json_object_gives_a_model_file_error(tmp_path, data):
    x, path = checked_model(tmp_path)
    manifest = tmp_path / "manifest.json"
    manifest.write_bytes(data)
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, x)
    assert str(manifest) in str(error.value)


@pytest.mark.parametrize("constant", ["NaN", "Infinity", "-Infinity"])
def test_a_manifest_with_a_constant_that_json_does_not_permit_is_invalid_json(tmp_path, constant):
    x, path = checked_model(tmp_path)
    manifest = tmp_path / "manifest.json"
    content = json.loads(manifest.read_text()) | {"test_metrics": {"p": {"rmse": 0}}}
    manifest.write_text(json.dumps(content).replace('"rmse": 0', f'"rmse": {constant}'))
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, x)
    assert str(manifest) in str(error.value) and "invalid JSON" in str(error.value)
