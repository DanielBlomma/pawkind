"""B-219 (tester): notebook 04 uses no photo score when the photo model file is not valid.

Each test runs the real photo score cell of the notebook on a synthetic model in a temporary folder.
"""

import json
import time
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

import photo_model as pm

NOTEBOOK = Path(__file__).parents[1] / "notebooks/04-adoption.ipynb"
IDS = pd.Index(["a", "b"], name="PetID")


def cell_source():
    cells = json.loads(NOTEBOOK.read_text(encoding="utf-8"))["cells"]
    sources = ["".join(c["source"]) for c in cells if c["cell_type"] == "code"]
    (source,) = [s for s in sources if "adoption-photo-scores-" in s]
    return source


def prepare(ml_dir, saved):
    """Write a valid model, its manifest and, when saved is true, the saved scores of the model."""
    (ml_dir / "data").mkdir()
    x = np.random.default_rng(0).normal(size=(30, 4))
    path = pm.save_model(pm.photo_model(1.0).fit(x, x.sum(axis=1)), ml_dir / "models")
    pm.write_manifest(path.parent, path, pd.DataFrame([{"model": "p", "rmse": 1.0}]), {})
    if saved:
        cache = ml_dir / "data" / f"adoption-photo-scores-{pm.sha256_of(path)[:12]}.csv"
        pd.DataFrame({"photo_score": [40.0, 50.0]}, index=IDS).to_csv(cache)
    return path


def run_cell(ml_dir, monkeypatch, used):
    """Run the cell. The list used records each read of saved scores and each calculation."""
    read_csv = pd.read_csv

    def read(*args, **kwargs):
        used.append("saved")
        return read_csv(*args, **kwargs)

    def calculate(paths, *_):
        used.append("calculated")
        return pd.Series([10.0, 20.0], index=paths.index)

    monkeypatch.setattr(pd, "read_csv", read)
    rows = pd.DataFrame({"photos": [1, 1]}, index=IDS)
    names = {"json": json, "time": time, "np": np, "pd": pd, "PRETRAINED": pm.PRETRAINED}
    names |= {"ML_DIR": ml_dir, "DATA_DIR": ml_dir / "data", "folder": ml_dir, "rows": rows}
    names |= {"is_train": np.array([True, True]), "load_photo_model": pm.load_model}
    names |= {"photo_scores": calculate, "ensure_pretrained": lambda folder: folder}
    exec(cell_source(), names)
    return rows["photo_score"].tolist()


@pytest.mark.parametrize(
    ("saved", "source", "scores"),
    [(True, "saved", [40.0, 50.0]), (False, "calculated", [10.0, 20.0])],
)
def test_a_valid_model_file_gives_the_scores(tmp_path, monkeypatch, saved, source, scores):
    prepare(tmp_path, saved)
    used = []
    assert run_cell(tmp_path, monkeypatch, used) == scores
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
        run_cell(tmp_path, monkeypatch, used)
    assert used == []
