"""The split, the metrics, the baselines and the manifest of notebook 04, on synthetic data."""

import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from sklearn.metrics import cohen_kappa_score

from adoption_model import (
    MANIFEST_FILE,
    accuracy,
    age_group,
    bootstrap_draws,
    bootstrap_metrics,
    cut_points,
    error_table,
    high_wait_summary,
    most_frequent,
    qwk,
    results_table,
    save_model,
    species_age_rule,
    to_class,
    verdict,
    write_manifest,
)
from baselines import SEED, check_one_split_per_group, group_split

PHOTO_MANIFEST = Path(__file__).parents[1] / "models" / "manifest.json"


def rescuers(count: int = 2000) -> pd.Series:
    rng = np.random.default_rng(3)
    names = [f"r{k}" for k in rng.integers(0, 400, count)]
    return pd.Series(names, index=[f"p{i}" for i in range(count)])


def test_the_split_keeps_each_rescuer_in_one_set_and_repeats_with_the_seed():
    groups = rescuers()

    split = group_split(groups, SEED)

    check_one_split_per_group(groups, split)
    assert split.equals(group_split(groups, SEED))
    shares = split.value_counts(normalize=True)
    assert set(shares.index) == {"train", "validation", "test"}
    assert shares["train"] > 0.5


def test_qwk_and_accuracy_agree_with_scikit_learn():
    rng = np.random.default_rng(5)
    t = rng.integers(0, 5, 500)
    p = np.clip(t + rng.integers(-2, 3, 500), 0, 4)

    assert qwk(t, p) == pytest.approx(cohen_kappa_score(t, p, weights="quadratic"))
    assert accuracy(t, p) == pytest.approx(np.mean(t == p))
    assert qwk(t, np.full(500, 2)) == pytest.approx(0.0)


def test_the_bootstrap_draws_whole_rescuers_and_repeats_with_the_seed():
    groups = pd.Series(["a", "a", "b", "c", "c", "c"])

    draws = bootstrap_draws(groups, samples=50, seed=1)

    for rows in draws:
        for name in ("a", "b", "c"):
            count = (groups[rows] == name).sum()
            assert count % (groups == name).sum() == 0
    assert all((x == z).all() for x, z in zip(draws, bootstrap_draws(groups, 50, 1), strict=True))


def test_the_interval_contains_the_point_and_is_wide_for_few_rescuers():
    groups = np.repeat(np.arange(20), 100)
    t = np.repeat(np.arange(20) % 5, 100)
    p = np.where(np.repeat(np.arange(20) % 2, 100) == 1, t, (t + 1) % 5)

    result = bootstrap_metrics(t, p, bootstrap_draws(groups))

    assert result["n"] == 2000
    for name in ("qwk", "accuracy"):
        assert result[f"{name}_low"] <= result[name] <= result[f"{name}_high"]
    assert result["accuracy_high"] - result["accuracy_low"] > 0.2


def test_the_cut_points_give_the_class_shares_of_training():
    scores = np.linspace(0, 1, 1000)
    y = pd.Series(np.repeat([0, 1, 2, 3, 4], [50, 150, 300, 200, 300]))

    classes = to_class(scores, cut_points(scores, y))

    assert np.bincount(classes).tolist() == pytest.approx([50, 150, 300, 200, 300], abs=1)


def test_the_baselines_use_only_the_training_rows():
    keys = pd.DataFrame(
        {"species": ["cat", "cat", "dog", "dog", "cat", "dog"], "age group": ["a"] * 4 + ["b"] * 2}
    )
    y = pd.Series([4, 4, 2, 1, 0, 0])
    is_train = pd.Series([True, True, True, True, False, False])

    assert most_frequent(y[is_train], y.index).tolist() == [4] * 6
    assert species_age_rule(keys, y, is_train).tolist() == [4, 4, 1, 1, 4, 4]


def test_age_groups():
    months = pd.Series([0, 3, 4, 12, 13, 36, 37, 255])

    assert age_group(months).tolist() == [
        "0-3 months", "0-3 months", "4-12 months", "4-12 months",
        "1-3 years", "1-3 years", "over 3 years", "over 3 years",
    ]  # fmt: skip


def test_the_error_table_has_each_species_and_age_group():
    keys = pd.DataFrame({"species": ["cat", "dog", "dog"], "age group": ["a", "a", "b"]})
    y = pd.Series([4, 1, 2])
    table = error_table(keys, y, {"m": pd.Series([4, 3, 2])})

    assert table[["group", "value", "n"]].values.tolist() == [
        ["species", "cat", 1], ["species", "dog", 2], ["age group", "a", 2], ["age group", "b", 1],
    ]  # fmt: skip
    assert table["m accuracy"].tolist() == [1.0, 0.5, 0.5, 1.0]
    assert table["m MAE"].tolist() == [0.0, 1.0, 1.0, 0.0]


def test_high_wait_summary():
    summary = high_wait_summary(pd.Series([4, 4, 1, 0]), pd.Series([4, 1, 4, 0]))

    assert summary == {"flagged_share": 0.5, "precision": 0.5, "recall": 0.5}


def test_the_verdict_says_in_plain_words_if_the_model_is_better():
    table = pd.DataFrame(
        [
            {"model": "m", "qwk": 0.3, "qwk_low": 0.25, "qwk_high": 0.35, "accuracy": 0.4},
            {"model": "b1", "qwk": 0.0, "qwk_low": 0.0, "qwk_high": 0.0, "accuracy": 0.3},
            {"model": "b2", "qwk": 0.2, "qwk_low": 0.15, "qwk_high": 0.26, "accuracy": 0.35},
        ]
    )

    better = verdict(table, "m")
    worse = verdict(table.assign(qwk=[0.1, 0.0, 0.2]), "m")

    assert better["better"] and better["best_baseline"] == "b2" and better["intervals_overlap"]
    assert better["text"].startswith("The model is better than the best baseline")
    assert not worse["better"] and "NOT better" in worse["text"]


def test_the_manifest_has_the_hash_and_the_photo_manifest_does_not_change(tmp_path):
    before = PHOTO_MANIFEST.read_bytes()
    model_file = save_model({"version": "1.0.0", "cuts": [1, 2, 3, 4]}, tmp_path)
    table = pd.DataFrame([{"model": "m", "n": 3, "qwk": 0.12345, "accuracy": 0.5}])

    path = write_manifest(tmp_path, model_file, table, {"features": ["species"]})

    manifest = json.loads(path.read_text())
    assert path.name == MANIFEST_FILE
    assert manifest["version"] == "1.0.0"
    assert manifest["file"] == "adoption-ridge-1.0.0.weights.json"
    assert manifest["sha256"] == hashlib.sha256(model_file.read_bytes()).hexdigest()
    assert manifest["high_wait"]["class"] == 4
    assert manifest["features"] == ["species"]
    assert manifest["test_metrics"] == {"m": {"n": 3, "qwk": 0.123, "accuracy": 0.5}}
    assert PHOTO_MANIFEST.read_bytes() == before


def test_results_table_gives_each_model_the_same_rows():
    t = pd.Series([0, 1, 2, 3, 4] * 20)
    groups = pd.Series(np.arange(100) // 5)

    table = results_table(t, {"a": t, "b": t}, groups)

    assert table["qwk_low"].tolist() == [1.0, 1.0]
    assert table.drop(columns="model").iloc[0].equals(table.drop(columns="model").iloc[1])
