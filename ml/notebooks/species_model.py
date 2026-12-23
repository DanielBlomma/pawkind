"""The cat or dog model of notebook 06: frozen DINOv2 embeddings and a logistic regression.

The notebook imports these functions. The tests in ml/tests/test_species_model.py use
synthetic numbers only.
"""

import hashlib
import json
import os
import tempfile
import zipfile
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


def photo_hashes(paths: pd.Series) -> pd.Series:
    """The SHA-256 of each photo, with the index of paths."""
    return paths.map(sha256_of)


def unique_photos(rows: pd.DataFrame, hashes: pd.Series) -> pd.DataFrame:
    """Keep one row for each photo hash: the row with the smallest PetID.

    Thus the same photo cannot be in two sets of the split.
    """
    keep = ~hashes.sort_index().duplicated()
    return rows[keep.reindex(rows.index)]


def _read_cache(cache: Path, ids: list) -> np.ndarray | None:
    """The embeddings of the cache file, or None when it is missing, invalid or for other ids."""
    if not cache.is_file():
        return None
    try:
        with np.load(cache, allow_pickle=False) as saved:
            if saved["ids"].tolist() == ids:
                return saved["x"]
    except (OSError, EOFError, ValueError, KeyError, zipfile.BadZipFile) as error:
        print(f"The embedding cache {cache.name} is not valid ({type(error).__name__}).")
    return None


def cached_embeddings(
    paths: pd.Series, hashes: pd.Series, onnx_path: Path, data_dir: Path
) -> np.ndarray:
    """The embedding of each photo, in the order of paths, from a cache file in data_dir.

    hashes is the SHA-256 of each photo. The name of the cache file has the SHA-256 of the
    pinned ONNX file and of the Ids and the photos. Each write goes to a new temporary folder in
    data_dir first, so a stopped run or a second run never leaves a cache file that looks
    complete.
    """
    lines = "".join(f"{i} {h}\n" for i, h in hashes.reindex(paths.index).items())
    key = f"{PRETRAINED['sha256'][:12]}-{hashlib.sha256(lines.encode()).hexdigest()[:12]}"
    cache = Path(data_dir) / f"species-embeddings-{key}.npz"
    x = _read_cache(cache, paths.index.tolist())
    if x is None:
        x = embed(list(paths), onnx_path)
        with tempfile.TemporaryDirectory(dir=data_dir) as folder:
            partial = Path(folder) / cache.name
            np.savez(partial, ids=np.array(paths.index, dtype=str), x=x)
            os.replace(partial, cache)
    return x


def species_model(alpha: float) -> Pipeline:
    """A scaler and a logistic regression with the L2 penalty alpha. Fit it on training rows."""
    return make_pipeline(StandardScaler(), LogisticRegression(alpha=alpha, max_iter=5000))


def pick_alpha(x_train, y_train, x_val, y_val, alphas=ALPHAS) -> tuple[float, pd.DataFrame]:
    """Fit one model for each alpha on the training rows. The highest validation accuracy wins.

    A tie takes the largest alpha, which is the strongest regularization.
    """
    scores = [
        accuracy(y_val, classes(species_model(a).fit(x_train, y_train), x_val)) for a in alphas
    ]
    table = pd.DataFrame({"alpha": alphas, "validation accuracy": scores})
    best = table["validation accuracy"] == table["validation accuracy"].max()
    return float(table.loc[best, "alpha"].max()), table


def classes(model: Pipeline, x: np.ndarray) -> np.ndarray:
    """1 (cat) when the probability of cat is 0.5 or more, else 0 (dog), as for the model file."""
    return (model.predict_proba(x)[:, 1] >= 0.5).astype(int)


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
