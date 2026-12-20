"""The model file of notebook 04 gives the same scores as the fitted model, with plain Python."""

import ast
import hashlib
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from adoption_model import DENSE, fit_model, save_model, to_class
from adoption_predict import is_high_wait, load_model, predict_class, predict_score

WORDS = ["calm", "shy", "playful", "old", "sick", "friendly", "loves", "kids", "cat", "dog"]


def animals(count: int = 300, seed: int = 7) -> tuple[pd.DataFrame, pd.Series]:
    """Synthetic animals: an older animal and the word "sick" wait longer."""
    rng = np.random.default_rng(seed)
    age = rng.integers(1, 120, count).astype(float)
    stories = [" ".join(rng.choice(WORDS, rng.integers(0, 12))) for _ in range(count)]
    stories[0], stories[1] = "", "Ünïcode ünïcode 小猫 CALM"
    rows = pd.DataFrame(
        {
            "species": rng.choice(["cat", "dog"], count),
            "age": age,
            "story": stories,
            "photos": rng.integers(0, 6, count),
            "photo_score": rng.uniform(1, 100, count),
        }
    )
    wait = age / 30 + rows["story"].str.count("sick") + rng.normal(0, 0.5, count)
    return rows, pd.Series(np.clip(wait.round(), 0, 4).astype(int))


@pytest.mark.parametrize("dense", [DENSE, DENSE + ["photo_score"]])
def test_the_file_gives_the_scores_and_classes_of_the_fitted_model(tmp_path, dense):
    rows, y = animals()
    weights, score = fit_model(rows, y, 1.0, dense)
    path = save_model(weights, tmp_path)
    model = load_model(path, hashlib.sha256(path.read_bytes()).hexdigest())
    columns = ["species", "age", "story", "photos"] + dense[3:]

    from_file = [predict_score(model, *row) for row in rows[columns].itertuples(index=False)]
    classes = [predict_class(model, *row) for row in rows[columns].itertuples(index=False)]

    assert np.abs(np.array(from_file) - score(rows)).max() < 1e-9
    assert classes == to_class(score(rows), weights["cuts"]).tolist()
    assert len(set(classes)) > 1


def test_a_missing_photo_score_gets_the_fill(tmp_path):
    rows, y = animals()
    weights, _ = fit_model(rows, y, 1.0, DENSE + ["photo_score"])
    weights["photo_score_fill"] = 42.0
    animal = ("cat", 24.0, "calm", 2)

    assert predict_score(weights, *animal) == predict_score(weights, *animal, 42.0)


def test_high_wait_is_the_high_wait_class_or_more():
    rows, y = animals()
    weights, _ = fit_model(rows, y, 1.0, DENSE)
    animal = ("dog", 100.0, "sick sick old", 0)

    weights["high_wait_class"] = predict_class(weights, *animal)
    assert is_high_wait(weights, *animal)
    weights["high_wait_class"] += 1
    assert not is_high_wait(weights, *animal)


def test_a_wrong_sha256_does_not_load(tmp_path):
    rows, y = animals()
    path = save_model(fit_model(rows, y, 1.0, DENSE)[0], tmp_path)

    with pytest.raises(ValueError, match="SHA-256"):
        load_model(path, "0" * 64)


def test_the_prediction_module_imports_only_the_standard_library():
    source = Path(__file__).parents[1] / "notebooks" / "adoption_predict.py"
    tree = ast.parse(source.read_text(encoding="utf-8"))
    names = {
        a.name.split(".")[0] for n in ast.walk(tree) if isinstance(n, ast.Import) for a in n.names
    }
    names |= {n.module.split(".")[0] for n in ast.walk(tree) if isinstance(n, ast.ImportFrom)}

    assert names <= sys.stdlib_module_names, names - sys.stdlib_module_names
