"""B-219 (tester): notebook 04 uses no photo score when the photo model file is not valid.

Each test runs the real setup cell and the real photo score cell on a synthetic model in a
temporary folder. Thus the test uses the check that the notebook imports.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

import adoption_model
import adoption_upload
import kaggle_data
import photo_model as pm

NOTEBOOK = Path(__file__).parents[1] / "notebooks/04-adoption.ipynb"
IDS = pd.Index(["a", "b"], name="PetID")


def cell_source(words):
    cells = json.loads(NOTEBOOK.read_text(encoding="utf-8"))["cells"]
    sources = ["".join(c["source"]) for c in cells if c["cell_type"] == "code"]
    (source,) = [s for s in sources if words in s]
    return source


def prepare(ml_dir, saved):
    """Write a valid model, its manifest and, when saved is true, the saved scores of the model."""
    (ml_dir / "notebooks").mkdir()
    (ml_dir / "data/train").mkdir(parents=True)
    animals = {"Type": [1, 2], "AdoptionSpeed": [0, 4], "RescuerID": ["r", "s"]}
    pd.DataFrame(animals, index=IDS).to_csv(ml_dir / "data/train/train.csv")
    x = np.random.default_rng(0).normal(size=(30, 4))
    path = pm.save_model(pm.photo_model(1.0).fit(x, x.sum(axis=1)), ml_dir / "models")
    pm.write_manifest(path.parent, path, pd.DataFrame([{"model": "p", "rmse": 1.0}]), {})
    if saved:
        cache = ml_dir / "data" / f"adoption-photo-scores-{pm.sha256_of(path)[:12]}.csv"
        pd.DataFrame({"photo_score": [40.0, 50.0]}, index=IDS).to_csv(cache)
    return path


def run_cells(ml_dir, monkeypatch, used):
    """Run the setup cell and the photo score cell. The list used records each use of scores.

    The check of the upload tools, the downloads and the ONNX embedding are stand-ins.
    """

    def calculate(paths, *_):
        used.append("calculated")
        return pd.Series([10.0, 20.0], index=paths.index)

    monkeypatch.setattr(adoption_upload, "check_upload_tools", lambda: None)
    monkeypatch.setattr(kaggle_data, "ensure_adoption_data", lambda folder: folder)
    monkeypatch.setattr(pm, "ensure_pretrained", lambda folder: folder)
    monkeypatch.setattr(adoption_model, "photo_scores", calculate)
    monkeypatch.chdir(ml_dir / "notebooks")
    names = {}
    exec(cell_source("from photo_model import"), names)

    read_csv = pd.read_csv

    def read(*args, **kwargs):
        used.append("saved")
        return read_csv(*args, **kwargs)

    monkeypatch.setattr(pd, "read_csv", read)
    names["rows"] = pd.DataFrame({"photos": [1, 1]}, index=IDS)
    names["is_train"] = np.array([True, True])
    exec(cell_source("adoption-photo-scores-"), names)
    return names["rows"]["photo_score"].tolist()


@pytest.mark.parametrize(
    ("saved", "source", "scores"),
    [(True, "saved", [40.0, 50.0]), (False, "calculated", [10.0, 20.0])],
)
def test_a_valid_model_file_gives_the_scores(tmp_path, monkeypatch, saved, source, scores):
    prepare(tmp_path, saved)
    used = []
    assert run_cells(tmp_path, monkeypatch, used) == scores
    assert used == [source]


@pytest.mark.parametrize("saved", [True, False])
@pytest.mark.parametrize(
    ("fault", "error"),
    [
        ("no manifest", FileNotFoundError),
        ("manifest is not JSON", json.JSONDecodeError),
        ("no model file", pm.ModelFileError),
        ("changed model file", pm.ModelFileError),
    ],
)
def test_a_fault_stops_the_cell_before_it_uses_scores(tmp_path, monkeypatch, saved, fault, error):
    path = prepare(tmp_path, saved)
    if fault == "no manifest":
        (path.parent / "manifest.json").unlink()
    elif fault == "manifest is not JSON":
        (path.parent / "manifest.json").write_text("{not json")
    elif fault == "no model file":
        path.unlink()
    else:
        path.write_text(path.read_text() + " ")
    used = []
    with pytest.raises(error):
        run_cells(tmp_path, monkeypatch, used)
    assert used == []
