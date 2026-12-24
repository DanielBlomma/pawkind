"""B-114: the photo model refuses weights with no version, also when the manifest version is null.

Each test makes synthetic weights and manifest.json in a temporary folder (no model file in git).
"""

import json

import numpy as np
import pytest
from test_b70_model_check import checked_model

from photo_model import (
    MODEL_VERSION,
    ModelFileError,
    photo_model,
    predict_from_file,
    results_table,
    save_model,
    sha256_of,
    write_manifest,
)

NO_VERSION = {"absent": ..., "null": None}
MANIFEST_VERSION = {"manifest null": None, "manifest valid": MODEL_VERSION}


def rewrite(path, weights_version, manifest_version):
    """Rewrite the weights and manifest.json, with the correct SHA-256 of the new weights."""
    weights = json.loads(path.read_text())
    del weights["version"]
    if weights_version is not ...:
        weights["version"] = weights_version
    path.write_text(json.dumps(weights, sort_keys=True) + "\n")
    manifest_path = path.parent / "manifest.json"
    manifest = json.loads(manifest_path.read_text())
    manifest |= {"sha256": sha256_of(path), "version": manifest_version}
    manifest_path.write_text(json.dumps(manifest))


@pytest.mark.parametrize("manifest_version", MANIFEST_VERSION.values(), ids=MANIFEST_VERSION)
@pytest.mark.parametrize("weights_version", NO_VERSION.values(), ids=NO_VERSION)
def test_weights_with_no_version_give_a_model_file_error(
    tmp_path, weights_version, manifest_version
):
    x, path = checked_model(tmp_path)
    rewrite(path, weights_version, manifest_version)
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, x[:1])
    assert str(error.value) == f"{path}: the weights have no version"


def test_a_valid_version_that_agrees_with_the_manifest_gives_the_same_prediction(tmp_path):
    r = np.random.default_rng(114)
    x = r.normal(size=(40, 6))
    model = photo_model(1.0).fit(x, x @ r.normal(size=6) + 50)
    path = save_model(model, tmp_path)
    write_manifest(tmp_path, path, results_table(x[:, 0], {"p": model.predict(x)}), {})
    assert json.loads(path.read_text())["version"] == MODEL_VERSION
    assert predict_from_file(path, x) == pytest.approx(model.predict(x), abs=1e-9)
