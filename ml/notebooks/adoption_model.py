"""The adoption-wait model of notebook 04, its baselines and its metrics.

The notebook imports these functions. The tests in ml/tests/test_adoption_model.py use
synthetic data only. The prediction from the model file is in adoption_predict.py.
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd
from scipy import sparse
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import Ridge
from sklearn.preprocessing import StandardScaler

from adoption_predict import TOKEN, features, predict_score
from baselines import SEED
from photo_model import embed, predict_from_file, sha256_of

MODEL_VERSION = "1.0.0"
MODEL_FILE = f"adoption-ridge-{MODEL_VERSION}.weights.json"
MANIFEST_FILE = "adoption-manifest.json"
CLASSES = 5  # AdoptionSpeed 0 to 4.
HIGH_WAIT_CLASS = 4  # No adoption after 100 days.
DENSE = ["is_cat", "log_age", "log_photos"]
ALPHAS = (0.3, 1.0, 3.0, 10.0, 30.0, 100.0)
BOOTSTRAP_SAMPLES = 2000
AGE_BINS = [-1, 3, 12, 36, np.inf]
AGE_GROUPS = ["0-3 months", "4-12 months", "1-3 years", "over 3 years"]


def age_group(months: pd.Series) -> pd.Series:
    return pd.cut(months, AGE_BINS, labels=AGE_GROUPS).astype(str)


def feature_frame(rows: pd.DataFrame) -> pd.DataFrame:
    """The numbers of each row, from adoption_predict.features, so the file agrees."""
    columns = ["species", "age", "photos", "photo_score"]
    values = [features(*row) for row in rows.reindex(columns=columns).itertuples(index=False)]
    return pd.DataFrame(values, index=rows.index)


def fit_model(rows: pd.DataFrame, y: pd.Series, alpha: float, dense: list[str]):
    """Fit the TF-IDF, the scaler and the ridge on rows. Return the weights and a scorer.

    rows has the columns story, species, age, photos and (when used) photo_score.
    The cut points match the class shares of y on the scores of rows.
    """
    vectorizer = TfidfVectorizer(
        token_pattern=TOKEN.pattern, sublinear_tf=True, min_df=5, max_features=5000
    )
    vectorizer.fit(rows["story"])
    scaler = StandardScaler().fit(feature_frame(rows)[dense])

    def matrix(new_rows):
        text = vectorizer.transform(new_rows["story"])
        return sparse.hstack([text, scaler.transform(feature_frame(new_rows)[dense])]).tocsr()

    ridge = Ridge(alpha=alpha).fit(matrix(rows), y)

    words = len(vectorizer.vocabulary_)
    weights = {
        "version": MODEL_VERSION,
        "alpha": float(alpha),
        "terms": {
            term: [float(vectorizer.idf_[i]), float(ridge.coef_[i])]
            for term, i in sorted(vectorizer.vocabulary_.items())
        },
        "dense": dense,
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "dense_coef": ridge.coef_[words:].tolist(),
        "intercept": float(ridge.intercept_),
        "high_wait_class": HIGH_WAIT_CLASS,
    }
    columns = ["species", "age", "story", "photos"]
    if "photo_score" in dense:
        columns.append("photo_score")

    def score(new_rows) -> np.ndarray:
        animals = new_rows[columns].itertuples(index=False)
        return np.array([predict_score(weights, *animal) for animal in animals])

    weights["cuts"] = cut_points(score(rows), y)
    return weights, score


def photo_scores(paths: pd.Series, onnx_path: Path, weights_file: Path) -> pd.Series:
    """The B-29 photo score of the photo at each path. A missing path (NaN) gets NaN."""
    known = paths.dropna()
    scores = predict_from_file(weights_file, embed(list(known), onnx_path))
    return pd.Series(scores, index=known.index).reindex(paths.index)


def cut_points(scores: np.ndarray, y: pd.Series) -> list[float]:
    """The score quantiles at the cumulative class shares of y, so the predicted shares match."""
    shares = np.bincount(np.asarray(y), minlength=CLASSES).cumsum()[:-1] / len(y)
    return np.quantile(scores, shares).tolist()


def to_class(scores: np.ndarray, cuts: list[float]) -> np.ndarray:
    """The number of cut points below each score, as adoption_predict.predict_class."""
    return np.searchsorted(cuts, scores, side="left")


def qwk(y_true, y_pred) -> float:
    """Quadratic weighted kappa of two class arrays (0 to 4)."""
    t, p = np.asarray(y_true, dtype=int), np.asarray(y_pred, dtype=int)
    observed = np.bincount(t * CLASSES + p, minlength=CLASSES**2).reshape(CLASSES, CLASSES)
    expected = np.outer(np.bincount(t, minlength=CLASSES), np.bincount(p, minlength=CLASSES))
    i, j = np.indices((CLASSES, CLASSES))
    w = (i - j) ** 2 / (CLASSES - 1) ** 2
    return float(1 - (w * observed).sum() / (w * expected / len(t)).sum())


def accuracy(y_true, y_pred) -> float:
    return float(np.mean(np.asarray(y_true) == np.asarray(y_pred)))


def bootstrap_draws(groups, samples=BOOTSTRAP_SAMPLES, seed=SEED) -> list[np.ndarray]:
    """Row indices of each sample: whole groups (rescuers) drawn with replacement.

    The same groups and seed give the same draws, so each model gets the same rows.
    """
    codes, uniques = pd.factorize(pd.Series(groups))
    rows = [np.flatnonzero(codes == k) for k in range(len(uniques))]
    picks = np.random.default_rng(seed).integers(0, len(rows), (samples, len(rows)))
    return [np.concatenate([rows[k] for k in pick]) for pick in picks]


def bootstrap_metrics(y_true, y_pred, draws: list[np.ndarray]) -> dict[str, float]:
    """QWK and accuracy with a percentile bootstrap 95 % interval over the draws."""
    t, p = np.asarray(y_true), np.asarray(y_pred)
    result = {"n": len(t)}
    for name, metric in (("qwk", qwk), ("accuracy", accuracy)):
        low, high = np.percentile([metric(t[d], p[d]) for d in draws], [2.5, 97.5])
        result |= {name: metric(t, p), f"{name}_low": float(low), f"{name}_high": float(high)}
    return result


def results_table(y_true, predictions: dict, groups) -> pd.DataFrame:
    draws = bootstrap_draws(groups)
    rows = [{"model": m} | bootstrap_metrics(y_true, p, draws) for m, p in predictions.items()]
    return pd.DataFrame(rows)


def most_frequent(y_train: pd.Series, index: pd.Index) -> pd.Series:
    return pd.Series(int(y_train.mode().min()), index=index)


def species_age_rule(keys: pd.DataFrame, y: pd.Series, is_train: pd.Series) -> pd.Series:
    """The most frequent training class of each species and age group of keys.

    A cell with no training row gets the most frequent class of all training rows.
    """
    cells = keys[is_train].assign(y=y[is_train]).groupby(list(keys.columns))["y"]
    rule = cells.agg(lambda c: int(c.mode().min())).rename("rule")
    joined = keys.join(rule, on=list(keys.columns))["rule"]
    return joined.fillna(most_frequent(y[is_train], keys.index)).astype(int)


def error_table(keys: pd.DataFrame, y_true: pd.Series, predictions: dict) -> pd.DataFrame:
    """For each species and each age group: n, and the accuracy and the MAE of each model.

    The MAE is the mean absolute distance between the predicted and the true class.
    """
    rows = []
    for column in keys.columns:
        for value, ids in keys.groupby(column).groups.items():
            row = {"group": column, "value": value, "n": len(ids)}
            for name, y_pred in predictions.items():
                error = (y_pred[ids] - y_true[ids]).abs()
                row |= {f"{name} accuracy": float((error == 0).mean()), f"{name} MAE": error.mean()}
            rows.append(row)
    return pd.DataFrame(rows)


def high_wait_summary(y_true: pd.Series, y_pred: pd.Series) -> dict[str, float]:
    """The share of animals with a high predicted wait, with its precision and recall."""
    flagged, true = y_pred >= HIGH_WAIT_CLASS, y_true >= HIGH_WAIT_CLASS
    return {
        "flagged_share": float(flagged.mean()),
        "precision": float((flagged & true).sum() / max(flagged.sum(), 1)),
        "recall": float((flagged & true).sum() / max(true.sum(), 1)),
    }


def verdict(table: pd.DataFrame, model: str) -> dict:
    """Compare the test QWK of the model with the best baseline (the highest test QWK)."""
    rows = table.set_index("model")
    best = rows.drop(index=model)["qwk"].idxmax()
    m, b = rows.loc[model], rows.loc[best]
    better = bool(m["qwk"] > b["qwk"])
    overlap = bool(m["qwk_low"] <= b["qwk_high"] and b["qwk_low"] <= m["qwk_high"])
    numbers = (
        f"test QWK {m['qwk']:.3f} against {b['qwk']:.3f} of the best baseline ({best}), "
        f"accuracy {m['accuracy']:.3f} against {b['accuracy']:.3f}"
    )
    text = (
        f"The model is better than the best baseline: {numbers}."
        if better
        else f"The model is NOT better than the best baseline: {numbers}. "
        "Use the best baseline, not the model."
    )
    text += (
        " The 95 % intervals of the two QWK values overlap, so the difference can be chance."
        if overlap
        else " The 95 % intervals of the two QWK values do not overlap."
    )
    return {"better": better, "best_baseline": best, "intervals_overlap": overlap, "text": text}


def save_model(weights: dict, folder: Path) -> Path:
    """Write the weights as JSON (no pickle). The same weights give the same bytes."""
    path = Path(folder) / MODEL_FILE
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(weights, sort_keys=True) + "\n", encoding="utf-8")
    return path


def write_manifest(folder: Path, model_path: Path, table: pd.DataFrame, facts: dict) -> Path:
    """Write adoption-manifest.json: version, file, SHA-256, features, threshold, metrics."""
    metrics = {row.pop("model"): row for row in table.round(3).to_dict("records")}
    manifest = {
        "version": MODEL_VERSION,
        "file": Path(model_path).name,
        "sha256": sha256_of(model_path),
        "seed": SEED,
        "high_wait": {"class": HIGH_WAIT_CLASS, "meaning": "no adoption after 100 days"},
        "test_metrics": metrics,
    } | facts
    path = Path(folder) / MANIFEST_FILE
    path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return path
