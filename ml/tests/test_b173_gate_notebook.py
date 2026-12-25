"""Run the gate cells of 06-species.ipynb on generated data (B-173).

The run "main" uses the small gate catalog of make_gate. The run "test" changes only the
embeddings and the labels of the held-out test photos, so it must give the same gate file.
"""

import hashlib
import json
import re

import numpy as np
import pandas as pd
import pytest
from notebook02_data import cell_text, copy_project, errors
from species_notebook_data import execute06, make_case

from species_gate import GATE_FILE, gate_split, pick_threshold, read_catalog
from species_model import pick_alpha, species_model

GATE = f"ml/models/{GATE_FILE}"
MANIFEST = "ml/models/species-manifest.json"
EMB = [f"e{i}" for i in range(8)]


def run(factory, name, change_test=False, break_photo=False):
    repo = factory.mktemp(name)
    notebooks = copy_project(repo)
    make_case(repo / "ml/data", 4.0)
    catalog_path = repo / "ml/species-gate/photos.csv"
    catalog = pd.read_csv(catalog_path, dtype=str, keep_default_na=False)
    if change_test:
        x = pd.read_csv(repo / "ml/data/embeddings.csv", index_col="PetID")
        stems = catalog.loc[catalog["set"] == "test", "file"].str.removesuffix(".jpg")
        x.loc[stems, "e1"] = -x.loc[stems, "e1"]
        x.to_csv(repo / "ml/data/embeddings.csv")
        catalog.loc[catalog["set"] == "test", "label"] = "other"
        catalog.to_csv(catalog_path, index=False)
    if break_photo:
        (repo / "ml/data/species-gate" / catalog.loc[0, "file"]).write_bytes(b"changed")
    return {"repo": repo, "nb": execute06(notebooks)}


@pytest.fixture(scope="module")
def runs(tmp_path_factory):
    with pytest.MonkeyPatch.context() as patch:
        patch.delenv("KAGGLE_API_TOKEN", raising=False)
        return {name: run(tmp_path_factory, name, name == "test") for name in ("main", "test")}


def reference(repo):
    """The gate that the rules give: fit on the train part, alpha and threshold from validation."""
    catalog = read_catalog(repo / "ml/species-gate/photos.csv")
    x = pd.read_csv(repo / "ml/data/embeddings.csv", index_col="PetID")
    x = x.loc[catalog.index.str.removesuffix(".jpg"), EMB].to_numpy(float)
    y = (catalog["label"] != "other").astype(int).to_numpy()
    part = gate_split(catalog.loc[catalog["set"] == "fit", "label"], 2024).reindex(catalog.index)
    train, val = (part == "train").to_numpy(), (part == "validation").to_numpy()
    alpha, _ = pick_alpha(x[train], y[train], x[val], y[val])
    model = species_model(alpha).fit(x[train], y[train])
    threshold, _ = pick_threshold(model.predict_proba(x[val])[:, 1], y[val])
    return model, threshold


def gate_of(repo):
    return json.loads((repo / GATE).read_text(encoding="utf-8"))


def test_the_notebook_fits_the_gate_on_the_train_part_and_tunes_it_on_validation(runs):
    repo = runs["main"]["repo"]
    assert errors(runs["main"]["nb"]) == []
    model, threshold = reference(repo)
    gate = gate_of(repo)
    scaler, logreg = model.named_steps.values()
    assert np.allclose(gate["mean"], scaler.mean_) and np.allclose(gate["coef"], logreg.coef_[0])
    assert gate["alpha"] == pytest.approx(logreg.alpha) and gate["threshold"] == threshold
    text = cell_text(runs["main"]["nb"], "gate_alpha, gate_table = pick_alpha")
    assert f"Selected gate threshold: {threshold:g}" in text


def test_the_manifest_names_the_gate_file_with_its_hash_and_the_results(runs):
    repo = runs["main"]["repo"]
    gate = json.loads((repo / MANIFEST).read_text(encoding="utf-8"))["gate"]
    assert gate["file"] == GATE_FILE
    assert gate["sha256"] == hashlib.sha256((repo / GATE).read_bytes()).hexdigest()
    assert gate["threshold"] == gate_of(repo)["threshold"]
    assert gate["photos"] == {"train": 30, "validation": 10, "test": 8}
    assert gate["held_out_other"] == {"n": 6, "suggested": 0}
    assert gate["held_out_cat_dog"]["n"] == 2
    text = cell_text(runs["main"]["nb"], "held = pd.DataFrame(")
    assert "Held-out photos that are not cats or dogs: 6, with a suggestion: 0" in text
    kaggle = re.search(r"Suggestions before the gate: (\d+), after: (\d+), kept: (\S+),", text)
    assert gate["kaggle_test"]["suggested_before"] == int(kaggle[1])
    assert gate["kaggle_test"]["suggested_after"] == int(kaggle[2]) <= int(kaggle[1])


def test_the_held_out_photos_change_no_fit_and_no_choice(runs):
    main, test = runs["main"], runs["test"]
    assert errors(test["nb"]) == []
    assert (test["repo"] / GATE).read_bytes() == (main["repo"] / GATE).read_bytes()
    count = json.loads((test["repo"] / MANIFEST).read_text(encoding="utf-8"))["gate"]
    assert count["held_out_other"]["n"] == 8


def test_a_changed_gate_photo_stops_the_run_before_the_manifest(tmp_path_factory, monkeypatch):
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)
    broken = run(tmp_path_factory, "broken", break_photo=True)
    found = errors(broken["nb"])
    assert found and "SHA-256 of the gate photo gate_fit_cat_00.jpg" in found[0].evalue
    assert not (broken["repo"] / GATE).exists() and not (broken["repo"] / MANIFEST).exists()
