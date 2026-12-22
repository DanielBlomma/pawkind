"""B-95 (tester): a broken manifest.json gives a ModelFileError, so the caller can fall back.

Each test makes a synthetic model file and manifest.json in a temporary folder, then calls
predict_from_file, the same as the caller.
"""

import hashlib
import json

import pytest
from test_b70_model_check import checked_model

from photo_model import MODEL_VERSION, ModelFileError, predict_from_file


def error_of(tmp_path, change):
    """Make a checked model, change its manifest.json and return the text of the ModelFileError."""
    x, path = checked_model(tmp_path)
    manifest = tmp_path / "manifest.json"
    change(manifest)
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, x)
    return manifest, path, str(error.value)


def write_content(content):
    return lambda manifest: manifest.write_text(json.dumps(content))


def edit(manifest, **fields):
    manifest.write_text(json.dumps(json.loads(manifest.read_text()) | fields))


@pytest.mark.parametrize("field", ["file", "sha256", "version"])
def test_k1_a_missing_field_gives_the_manifest_path_and_missing_field(tmp_path, field):
    def drop(manifest):
        content = json.loads(manifest.read_text())
        del content[field]
        manifest.write_text(json.dumps(content))

    manifest, _, text = error_of(tmp_path, drop)
    assert text == f"{manifest}: missing field {field}"


# The JSON parser has a depth limit: a deeper manifest also counts as invalid JSON.
DEEP = b"[" * 100000
INVALID = {
    "empty": b"",
    "not json": b"{not json",
    "whitespace only": b"  \n ",
    "not utf-8": b"\xff",
    "utf-8 bom": b'\xef\xbb\xbf{"file": "a", "sha256": "b", "version": "c"}',
    "deep unclosed array": DEEP,
    "deep array in an object": b'{"file": "a", "sha256": "b", "version": "c", "x": ' + DEEP,
    "deep closed array": DEEP + b"]" * 100000,
}


@pytest.mark.parametrize("data", INVALID.values(), ids=INVALID.keys())
def test_k2_a_manifest_that_is_not_json_gives_the_manifest_path_and_invalid_json(tmp_path, data):
    manifest, _, text = error_of(tmp_path, lambda m: m.write_bytes(data))
    assert text == f"{manifest}: invalid JSON"


def test_k2_a_second_json_object_after_the_manifest_is_invalid_json(tmp_path):
    def append(manifest):
        manifest.write_text(manifest.read_text() + '{"file": "x"}\n')

    manifest, _, text = error_of(tmp_path, append)
    assert text == f"{manifest}: invalid JSON"


@pytest.mark.parametrize("content", [[], None, "x", 5, ["file", "sha256", "version"]])
def test_a_json_value_that_is_not_an_object_gives_expected_a_json_object(tmp_path, content):
    manifest, _, text = error_of(tmp_path, write_content(content))
    assert text == f"{manifest}: expected a JSON object"


def test_a_file_field_with_the_value_null_gives_a_model_file_error(tmp_path):
    manifest, path, text = error_of(tmp_path, lambda m: edit(m, file=None))
    assert text == f"{path}: expected the file None of {manifest}"


def test_a_sha256_field_with_the_value_null_gives_a_model_file_error(tmp_path):
    _, path, text = error_of(tmp_path, lambda m: edit(m, sha256=None))
    actual = hashlib.sha256(path.read_bytes()).hexdigest()
    assert text == f"{path}: expected SHA-256 None, actual {actual}"


def test_a_version_field_with_the_value_null_gives_a_model_file_error(tmp_path):
    _, path, text = error_of(tmp_path, lambda m: edit(m, version=None))
    assert text == f"{path}: expected version None, actual {MODEL_VERSION}"


def test_a_missing_manifest_still_gives_the_manifest_is_missing(tmp_path):
    manifest, _, text = error_of(tmp_path, lambda m: m.unlink())
    assert text == f"The manifest {manifest} is missing"
