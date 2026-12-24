"""B-114 tester proof: weights with an absent or null version never give a prediction.

Each test writes the weights and manifest.json by hand in tmp_path (no model file in git).
"""

import hashlib
import json

import numpy as np
import pytest

from photo_model import MODEL_FILE, MODEL_VERSION, ModelFileError, predict_from_file

ABSENT = object()
WEIGHTS = {"mean": [1.0, 2.0], "scale": [2.0, 4.0], "coef": [3.0, 5.0], "intercept": 40.0}
ROWS = np.array([[1.0, 2.0], [3.0, 6.0]])
# predict_from_file on e353685 (before the change) gave exactly these values for WEIGHTS and ROWS.
BASE_PREDICTION = np.array([40.0, 48.0])


def write_model(folder, weights_version, manifest_version):
    weights = dict(WEIGHTS)
    if weights_version is not ABSENT:
        weights["version"] = weights_version
    path = folder / MODEL_FILE
    path.write_text(json.dumps(weights) + "\n", encoding="utf-8")
    sha = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest = {"file": MODEL_FILE, "sha256": sha, "version": manifest_version}
    (folder / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    return path


@pytest.mark.parametrize("manifest_version", [None, MODEL_VERSION], ids=["mnull", "mvalid"])
@pytest.mark.parametrize("weights_version", [ABSENT, None], ids=["absent", "null"])
def test_k1_weights_with_no_version_raise_model_file_error(
    tmp_path, weights_version, manifest_version
):
    path = write_model(tmp_path, weights_version, manifest_version)
    with pytest.raises(ModelFileError) as error:
        predict_from_file(path, ROWS[:1])
    assert str(path) in str(error.value)
    assert "weights have no version" in str(error.value)


def test_k2_a_valid_version_gives_the_same_prediction_as_before(tmp_path):
    path = write_model(tmp_path, MODEL_VERSION, MODEL_VERSION)
    np.testing.assert_array_equal(predict_from_file(path, ROWS), BASE_PREDICTION)
