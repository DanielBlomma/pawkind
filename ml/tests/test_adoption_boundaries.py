"""The saved model must keep the same class at a cut point."""

import hashlib

import numpy as np
import pandas as pd
import pytest
from sklearn.linear_model import Ridge

from adoption_model import DENSE, fit_model, save_model, to_class
from adoption_predict import load_model, predict_class, predict_score


@pytest.mark.parametrize("seed", [1, 2, 7])
@pytest.mark.parametrize("photo", [False, True])
def test_saved_classes_at_cut_points(tmp_path, monkeypatch, seed, photo):
    rng = np.random.default_rng(seed)
    n = 300
    rows = pd.DataFrame(
        {
            "species": rng.choice(["cat", "dog"], n),
            "age": rng.choice([3, 12, 24], n),
            "story": rng.choice(["calm dog", "old shy cat", "friendly playful dog"], n),
            "photos": rng.choice([0, 1, 2], n),
            "photo_score": rng.choice([20.0, 40.0, 60.0], n),
        }
    )
    y = pd.Series(np.clip((rows.age / 10 + (rows.species == "cat")).round(), 0, 4).astype(int))
    original_fit = Ridge.fit
    reference = []

    def capture(self, x, target):
        result = original_fit(self, x, target)
        reference.append(self.predict(x))
        return result

    monkeypatch.setattr(Ridge, "fit", capture)
    dense = DENSE + ["photo_score"] if photo else DENSE
    weights, score = fit_model(rows, y, 1.0, dense)
    fitted_scores = score(rows)
    np.testing.assert_allclose(fitted_scores, reference[0], rtol=0, atol=1e-9)
    path = save_model(weights, tmp_path)
    model = load_model(path, hashlib.sha256(path.read_bytes()).hexdigest())
    columns = ["species", "age", "story", "photos"] + (["photo_score"] if photo else [])
    animals = list(rows[columns].itertuples(index=False))
    saved_scores = np.array([predict_score(model, *animal) for animal in animals])
    classes = [predict_class(model, *animal) for animal in animals]
    np.testing.assert_allclose(saved_scores, fitted_scores, rtol=0, atol=1e-9)
    assert classes == to_class(fitted_scores, weights["cuts"]).tolist()
