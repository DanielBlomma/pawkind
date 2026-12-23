"""The cat or dog model of notebook 06: frozen DINOv2 embeddings and a logistic regression.

The notebook imports these functions. The tests in ml/tests/test_species_model.py use
synthetic numbers only.
"""

import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

from adoption_model import accuracy, bootstrap_draws
from baselines import CUTS, SEED, SETS
from photo_model import PRETRAINED, embed, sha256_of

MODEL_VERSION = "1.0.0"
MODEL_FILE = f"species-logreg-{MODEL_VERSION}.weights.json"
MANIFEST_FILE = "species-manifest.json"
GOAL = 0.95  # The test accuracy that B-99 asks for.
CLASSES = ["dog", "cat"]  # is_cat 0 and 1.
TYPES = {1: "dog", 2: "cat"}  # The Type column of the adoption data.
ALPHAS = np.logspace(-2, 4, 13)
SHARES = [round(b - a, 2) for a, b in zip((0, *CUTS), (*CUTS, 1), strict=True)]  # 0.7, 0.15, 0.15


def species_rows(raw: pd.DataFrame, folder: Path) -> pd.DataFrame:
    """One row for each animal with a photo: the first photo, is_cat and the rescuer.

    raw is train.csv with the index PetID. Raise ValueError for a Type that is not 1 or 2.
    """
    if not set(raw["Type"]) <= set(TYPES):
        raise ValueError("Type must be 1 (dog) or 2 (cat)")
    pets = raw[raw["PhotoAmt"] > 0]
    return pd.DataFrame(
        {
            "path": [Path(folder) / f"train_images/{i}-1.jpg" for i in pets.index],
            "is_cat": (pets["Type"] == 2).astype(int),
            "rescuer": pets["RescuerID"],
        },
        index=pets.index,
    )


def photos_digest(paths: pd.Series) -> str:
    """The SHA-256 of the Ids and of each photo. A changed photo gives a new value."""
    lines = "".join(f"{i} {sha256_of(path)}\n" for i, path in paths.items())
    return hashlib.sha256(lines.encode()).hexdigest()


def cached_embeddings(paths: pd.Series, onnx_path: Path, data_dir: Path) -> np.ndarray:
    """The embedding of each photo, in the order of paths, from a cache file in data_dir.

    The name of the cache file has the SHA-256 of the pinned ONNX file and of the photos.
    """
    key = f"{PRETRAINED['sha256'][:12]}-{photos_digest(paths)[:12]}"
    cache = Path(data_dir) / f"species-embeddings-{key}.npz"
    if cache.is_file():
        saved = np.load(cache, allow_pickle=False)
        if saved["ids"].tolist() == paths.index.tolist():
            return saved["x"]
    x = embed(list(paths), onnx_path)
    np.savez(cache, ids=np.array(paths.index, dtype=str), x=x)
    return x


def species_model(alpha: float) -> Pipeline:
    """A scaler and a logistic regression with the L2 penalty alpha. Fit it on training rows."""
    return make_pipeline(StandardScaler(), LogisticRegression(alpha=alpha, max_iter=5000))


def pick_alpha(x_train, y_train, x_val, y_val, alphas=ALPHAS) -> tuple[float, pd.DataFrame]:
    """Fit one model for each alpha on the training rows. The highest validation accuracy wins.

    A tie takes the largest alpha, which is the strongest regularization.
    """
    scores = [
        accuracy(y_val, species_model(a).fit(x_train, y_train).predict(x_val)) for a in alphas
    ]
    table = pd.DataFrame({"alpha": alphas, "validation accuracy": scores})
    best = table["validation accuracy"] == table["validation accuracy"].max()
    return float(table.loc[best, "alpha"].max()), table


def held_out_metrics(y_true, y_pred, groups) -> dict:
    """n and the accuracy with a bootstrap 95 % interval over whole groups (rescuers).

    Also n and the accuracy of each class.
    """
    t, p = np.asarray(y_true), np.asarray(y_pred)
    values = [accuracy(t[d], p[d]) for d in bootstrap_draws(groups)]
    low, high = np.percentile(values, [2.5, 97.5])
    result = {"n": len(t), "accuracy": accuracy(t, p)}
    result |= {"accuracy_low": float(low), "accuracy_high": float(high)}
    for k, name in enumerate(CLASSES):
        result |= {f"{name}_n": int((t == k).sum()), f"{name}_accuracy": accuracy(p[t == k], k)}
    return result


def save_model(model: Pipeline, folder: Path) -> Path:
    """Write the scaler and the logistic regression as JSON (no pickle)."""
    scaler, logreg = model.named_steps["standardscaler"], model.named_steps["logisticregression"]
    weights = {
        "version": MODEL_VERSION,
        "pretrained": PRETRAINED["name"],
        "revision": PRETRAINED["revision"],
        "embedding": "CLS token of last_hidden_state",
        "classes": CLASSES,
        "alpha": float(logreg.alpha),
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "coef": logreg.coef_[0].tolist(),
        "intercept": float(logreg.intercept_[0]),
    }
    path = Path(folder) / MODEL_FILE
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(weights, sort_keys=True) + "\n", encoding="utf-8")
    return path


def cat_probability(weights: dict, x: np.ndarray) -> np.ndarray:
    """The probability of cat for each embedding, from the weights of the model file."""
    z = (np.asarray(x, dtype=float) - np.array(weights["mean"])) / np.array(weights["scale"])
    return 1 / (1 + np.exp(-(z @ np.array(weights["coef"]) + weights["intercept"])))


def write_manifest(folder: Path, model_path: Path, metrics: dict, facts: dict) -> Path:
    """Write species-manifest.json: version, file, SHA-256, pretrained model, split, metrics."""
    manifest = {
        "version": MODEL_VERSION,
        "file": Path(model_path).name,
        "sha256": sha256_of(model_path),
        "pretrained": PRETRAINED,
        "seed": SEED,
        "classes": CLASSES,
        "goal_accuracy": GOAL,
        "meets_goal": bool(metrics["accuracy"] >= GOAL),
        "test_metrics": {k: round(v, 4) if isinstance(v, float) else v for k, v in metrics.items()},
        "split": {"group": "RescuerID", "shares": dict(zip(SETS, SHARES, strict=True))},
    } | facts
    path = Path(folder) / MANIFEST_FILE
    path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return path
