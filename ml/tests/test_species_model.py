"""The cat or dog model of notebook 06, with synthetic numbers only (no data, no download)."""

import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

import species_model
from baselines import SEED, check_one_split_per_group, group_split
from photo_model import PRETRAINED
from species_model import (
    GOAL,
    MANIFEST_FILE,
    MODEL_FILE,
    cached_embeddings,
    cat_probability,
    held_out_metrics,
    pick_alpha,
    save_model,
    species_rows,
    write_manifest,
)
from species_model import species_model as make_model

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "ml/models"


def raw_data(n: int = 300) -> pd.DataFrame:
    rng = np.random.default_rng(5)
    return pd.DataFrame(
        {
            "Type": rng.integers(1, 3, n),
            "PhotoAmt": rng.integers(0, 4, n),
            "RescuerID": [f"r{k}" for k in rng.integers(0, 40, n)],
        },
        index=pd.Index([f"p{i}" for i in range(n)], name="PetID"),
    )


def embeddings(y: np.ndarray, seed: int = 1) -> np.ndarray:
    """Two clouds of 8 numbers: the class moves the first number."""
    x = np.random.default_rng(seed).normal(size=(len(y), 8))
    x[:, 0] += 2 * y
    return x


def git(*args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)


def test_the_rows_are_the_animals_with_a_photo_with_the_first_photo_and_the_label(tmp_path):
    raw = raw_data()
    rows = species_rows(raw, tmp_path)
    assert list(rows.index) == list(raw.index[raw["PhotoAmt"] > 0])
    assert rows["path"].tolist() == [tmp_path / f"train_images/{i}-1.jpg" for i in rows.index]
    assert rows["is_cat"].tolist() == (raw.loc[rows.index, "Type"] == 2).astype(int).tolist()
    assert rows["rescuer"].equals(raw.loc[rows.index, "RescuerID"])


def test_a_type_that_is_not_dog_or_cat_stops_the_run(tmp_path):
    raw = raw_data()
    raw.iloc[0, raw.columns.get_loc("Type")] = 3
    with pytest.raises(ValueError, match="Type must be 1"):
        species_rows(raw, tmp_path)


def test_the_split_keeps_each_rescuer_in_one_set_and_repeats_with_the_seed(tmp_path):
    rows = species_rows(raw_data(), tmp_path)
    split = group_split(rows["rescuer"], SEED)
    check_one_split_per_group(rows["rescuer"], split)
    assert split.equals(group_split(rows["rescuer"], SEED))
    assert set(split) == {"train", "validation", "test"}


def test_pick_alpha_uses_the_validation_rows_and_a_tie_takes_the_largest_alpha():
    y = np.repeat([0, 1], 100)
    x, x_val = embeddings(y), embeddings(y, seed=4)
    alpha, table = pick_alpha(x, y, x_val, y, alphas=[0.01, 1.0, 1e6])
    assert table["validation accuracy"].tolist() == [
        (make_model(a).fit(x, y).predict(x_val) == y).mean() for a in (0.01, 1.0, 1e6)
    ]
    assert table.set_index("alpha")["validation accuracy"][alpha] == max(
        table["validation accuracy"]
    )
    # Two validation rows far from the boundary: each alpha gets accuracy 1, so the largest wins.
    far = np.zeros((2, 8))
    far[:, 0] = [-8, 10]
    alpha, table = pick_alpha(x, y, far, np.array([0, 1]), alphas=[0.1, 10.0, 1.0])
    assert table["validation accuracy"].tolist() == [1.0, 1.0, 1.0]
    assert alpha == 10.0


def test_the_held_out_metrics_give_an_interval_over_rescuers_and_each_class():
    rng = np.random.default_rng(3)
    y = rng.integers(0, 2, 400)
    predicted = np.where(rng.random(400) < 0.9, y, 1 - y)
    groups = [f"r{k}" for k in rng.integers(0, 80, 400)]
    metrics = held_out_metrics(y, predicted, groups)
    assert metrics == held_out_metrics(y, predicted, groups)
    assert metrics["n"] == 400
    assert metrics["accuracy"] == (y == predicted).mean()
    assert metrics["accuracy_low"] < metrics["accuracy"] < metrics["accuracy_high"]
    assert metrics["cat_n"] + metrics["dog_n"] == 400
    assert metrics["cat_accuracy"] == (predicted[y == 1] == 1).mean()
    assert metrics["dog_accuracy"] == (predicted[y == 0] == 0).mean()


def test_the_model_file_gives_the_same_probabilities_and_the_same_bytes(tmp_path):
    y = np.repeat([0, 1], 50)
    x = embeddings(y)
    model = make_model(1.0).fit(x, y)
    path = save_model(model, tmp_path / "a")
    weights = json.loads(path.read_text(encoding="utf-8"))
    assert path.name == MODEL_FILE
    assert weights["version"] == species_model.MODEL_VERSION
    assert weights["pretrained"] == PRETRAINED["name"]
    assert weights["classes"] == ["dog", "cat"]
    new = embeddings(y, seed=2)
    assert np.allclose(cat_probability(weights, new), model.predict_proba(new)[:, 1], atol=1e-12)
    again = save_model(make_model(1.0).fit(x, y), tmp_path / "b")
    assert again.read_bytes() == path.read_bytes()


def test_the_manifest_has_the_hash_the_split_and_the_goal(tmp_path):
    model_file = tmp_path / MODEL_FILE
    model_file.write_text("{}\n")
    metrics = {"n": 10, "accuracy": 0.94999, "accuracy_low": 0.9, "accuracy_high": 0.99}
    path = write_manifest(tmp_path, model_file, metrics, {"alpha": 10.0})
    manifest = json.loads(path.read_text(encoding="utf-8"))
    assert path.name == MANIFEST_FILE
    assert manifest["file"] == MODEL_FILE
    assert manifest["sha256"] == hashlib.sha256(b"{}\n").hexdigest()
    assert manifest["pretrained"] == PRETRAINED
    assert manifest["seed"] == SEED
    assert manifest["split"] == {
        "group": "RescuerID",
        "shares": {"train": 0.7, "validation": 0.15, "test": 0.15},
    }
    assert manifest["alpha"] == 10.0
    # The goal uses the accuracy before rounding: 0.94999 rounds to 0.95, but it is too low.
    assert manifest["test_metrics"]["accuracy"] == 0.95
    assert manifest["meets_goal"] is False


def test_the_embedding_cache_is_used_only_for_the_same_photos(tmp_path, monkeypatch):
    calls = []

    def fake_embed(paths, onnx_path):
        calls.append(len(paths))
        return np.arange(len(paths) * 2, dtype=float).reshape(-1, 2)

    monkeypatch.setattr(species_model, "embed", fake_embed)
    paths = pd.Series({f"p{i}": tmp_path / f"p{i}.jpg" for i in range(3)})
    for i, path in enumerate(paths):
        path.write_bytes(bytes([i]))
    first = cached_embeddings(paths, tmp_path / "model.onnx", tmp_path)
    assert np.array_equal(cached_embeddings(paths, tmp_path / "model.onnx", tmp_path), first)
    assert calls == [3]
    paths.iloc[0].write_bytes(b"a new photo")
    cached_embeddings(paths, tmp_path / "model.onnx", tmp_path)
    assert calls == [3, 3]
    caches = list(tmp_path.glob(f"species-embeddings-{PRETRAINED['sha256'][:12]}-*.npz"))
    assert len(caches) == 2


def test_the_committed_manifest_meets_the_goal_and_names_the_model_file():
    manifest = json.loads((MODELS / MANIFEST_FILE).read_text(encoding="utf-8"))
    assert manifest["version"] == species_model.MODEL_VERSION
    assert manifest["file"] == MODEL_FILE
    assert len(manifest["sha256"]) == 64
    assert manifest["pretrained"] == PRETRAINED
    assert manifest["seed"] == SEED
    assert manifest["split"]["group"] == "RescuerID"
    metrics = manifest["test_metrics"]
    assert metrics["accuracy_low"] <= metrics["accuracy"] <= metrics["accuracy_high"]
    assert manifest["meets_goal"] is True and metrics["accuracy"] >= GOAL
    assert sum(manifest["sizes"].values()) > metrics["n"] == manifest["sizes"]["test"]


def test_git_ignores_the_model_file_and_the_embedding_cache_and_tracks_the_manifest():
    for name in (f"ml/models/{MODEL_FILE}", "ml/data/species-embeddings-abc-def.npz"):
        assert git("check-ignore", "-q", name).returncode == 0, name
        assert git("ls-files", "--error-unmatch", name).returncode != 0, name
    assert git("check-ignore", "-q", f"ml/models/{MANIFEST_FILE}").returncode == 1
