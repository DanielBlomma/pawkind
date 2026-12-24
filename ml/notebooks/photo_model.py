"""The photo model of notebook 03: frozen DINOv2 embeddings and a ridge regression.

The notebook imports these functions. The tests in ml/tests/test_photo_model.py use
synthetic numbers only.
"""

import hashlib
import json
import os
import tempfile
import urllib.request
from collections.abc import Sequence
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image
from sklearn.linear_model import Ridge
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

from baselines import SEED, scores

MODEL_VERSION = "1.0.0"
MODEL_FILE = f"photo-ridge-{MODEL_VERSION}.weights.json"
PRETRAINED = {
    "name": "facebook/dinov2-small",
    "license": "Apache-2.0",
    "license_source": "https://huggingface.co/facebook/dinov2-small",
    "onnx_repo": "onnx-community/dinov2-small",
    "onnx_file": "onnx/model.onnx",
    "revision": "8b1f705a3a7f6f062f6bdd21986c1583d3ef105d",
    "sha256": "f22797eabf810a75e41de68d378541ebea372122b25c4ce3ef25ff618250c20a",
}
ALPHAS = np.logspace(-2, 5, 15)
BOOTSTRAP_SAMPLES = 2000
RESIZE, CROP = 256, 224  # As preprocessor_config.json of the ONNX repo.
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def sha256_of(path: Path) -> str:
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def ensure_pretrained(folder: Path) -> Path:
    """Download the pinned ONNX file one time. Stop when its SHA-256 is not the pinned one."""
    path = Path(folder) / "dinov2-small.onnx"
    if path.exists() and sha256_of(path) == PRETRAINED["sha256"]:
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    # Each call has its own temporary file in the same folder, so the replace stays atomic.
    descriptor, name = tempfile.mkstemp(dir=path.parent, prefix="dinov2-small.", suffix=".partial")
    os.close(descriptor)
    partial = Path(name)
    repo, revision, file = PRETRAINED["onnx_repo"], PRETRAINED["revision"], PRETRAINED["onnx_file"]
    url = f"https://huggingface.co/{repo}/resolve/{revision}/{file}"
    try:
        urllib.request.urlretrieve(url, partial)
        if sha256_of(partial) != PRETRAINED["sha256"]:
            raise ValueError("The downloaded ONNX file does not have the pinned SHA-256")
        partial.replace(path)
    finally:
        partial.unlink(missing_ok=True)  # After the replace, the file is not there.
    return path


def pixels(path: Path) -> np.ndarray:
    """RGB, shortest edge 256 (bicubic), center crop 224, scale to 0..1, ImageNet mean and std."""
    with Image.open(path) as image:
        image = image.convert("RGB")
    width, height = image.size
    long = int(RESIZE * max(width, height) / min(width, height))  # int, as transformers does.
    size = (RESIZE, long) if width <= height else (long, RESIZE)
    image = image.resize(size, Image.Resampling.BICUBIC)
    left, top = (image.width - CROP) // 2, (image.height - CROP) // 2
    image = image.crop((left, top, left + CROP, top + CROP))
    x = np.asarray(image, dtype=np.float32) / 255
    return ((x - MEAN) / STD).transpose(2, 0, 1)


def embed(paths: Sequence[Path], model_path: Path, batch: int = 32) -> np.ndarray:
    """Return the CLS embedding (384 float64 values) of each photo, in the order of paths."""
    import onnxruntime as ort

    ort.set_default_logger_severity(3)
    session = ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
    rows = []
    for start in range(0, len(paths), batch):
        x = np.stack([pixels(path) for path in paths[start : start + batch]])
        rows.append(session.run(None, {"pixel_values": x})[0][:, 0].copy())
    return np.concatenate(rows).astype(np.float64)  # scikit-learn and the file agree in float64.


def photo_model(alpha: float) -> Pipeline:
    """A scaler and a ridge regression. Fit it on the training rows only."""
    return make_pipeline(StandardScaler(), Ridge(alpha=alpha))


def pick_alpha(x_train, y_train, x_val, y_val, alphas=ALPHAS) -> tuple[float, pd.DataFrame]:
    """Fit one model for each alpha on the training rows. The lowest validation RMSE wins."""
    rmse = [
        scores(y_val, photo_model(a).fit(x_train, y_train).predict(x_val))["rmse"] for a in alphas
    ]
    table = pd.DataFrame({"alpha": alphas, "validation rmse": rmse})
    return float(table.loc[table["validation rmse"].idxmin(), "alpha"]), table


def bootstrap_scores(y_true, y_pred, samples=BOOTSTRAP_SAMPLES, seed=SEED) -> dict[str, float]:
    """RMSE and MAE with a percentile bootstrap 95 % interval over the rows.

    The same seed gives the same resampled rows for each model, so the intervals of
    two models on the same rows are comparable.
    """
    error = np.asarray(y_pred, dtype=float) - np.asarray(y_true, dtype=float)
    rows = np.random.default_rng(seed).integers(0, len(error), (samples, len(error)))
    resampled = {"rmse": np.sqrt((error[rows] ** 2).mean(1)), "mae": np.abs(error[rows]).mean(1)}
    result = {"n": len(error)}
    for name, point in scores(y_true, y_pred).items():
        low, high = np.percentile(resampled[name], [2.5, 97.5])
        result |= {name: point, f"{name}_low": float(low), f"{name}_high": float(high)}
    return result


def results_table(y_true, predictions: dict) -> pd.DataFrame:
    """One row for each model: n, RMSE and MAE, each with its 95 % interval."""
    rows = [{"model": m} | bootstrap_scores(y_true, p) for m, p in predictions.items()]
    return pd.DataFrame(rows)


def verdict(table: pd.DataFrame, model: str) -> dict:
    """Compare the test RMSE of the model with the best baseline (the lowest test RMSE)."""
    rows = table.set_index("model")
    best = rows.drop(index=model)["rmse"].idxmin()
    m, b = rows.loc[model], rows.loc[best]
    better = bool(m["rmse"] < b["rmse"])
    overlap = bool(m["rmse_low"] <= b["rmse_high"] and b["rmse_low"] <= m["rmse_high"])
    numbers = f"test RMSE {m['rmse']:.3f} against {b['rmse']:.3f} of the best baseline ({best})"
    text = (
        f"The photo model is better than the best baseline: {numbers}."
        if better
        else f"The photo model is NOT better than the best baseline: {numbers}. "
        "Use the best baseline, not the photo model."
    )
    text += (
        " The 95 % intervals of the two RMSE values overlap, so the difference can be chance."
        if overlap
        else " The 95 % intervals of the two RMSE values do not overlap."
    )
    return {"better": better, "best_baseline": best, "intervals_overlap": overlap, "text": text}


def extremes(error: pd.Series, count: int = 6) -> tuple[pd.Index, pd.Index]:
    """The rows with the largest and with the smallest absolute error."""
    size = error.abs().sort_values(kind="stable")
    return size.index[::-1][:count], size.index[:count]


def subgroup_table(flags: pd.DataFrame, y_true: pd.Series, predictions: dict) -> pd.DataFrame:
    """For each flag and each value 0 and 1: n, and the RMSE and the MAE of each model."""
    rows = []
    for flag in flags.columns:
        for value in (0, 1):
            ids = flags.index[flags[flag] == value]
            row = {"flag": flag, "value": value, "n": len(ids)}
            for name, y_pred in predictions.items():
                metric = scores(y_true[ids], y_pred[ids]) if len(ids) else {"rmse": np.nan}
                row |= {f"{name} RMSE": metric["rmse"], f"{name} MAE": metric.get("mae", np.nan)}
            rows.append(row)
    return pd.DataFrame(rows)


def save_model(model: Pipeline, folder: Path) -> Path:
    """Write the scaler and the ridge as JSON (no pickle). The same model gives the same bytes."""
    scaler, ridge = model.named_steps["standardscaler"], model.named_steps["ridge"]
    weights = {
        "version": MODEL_VERSION,
        "pretrained": PRETRAINED["name"],
        "revision": PRETRAINED["revision"],
        "embedding": "CLS token of last_hidden_state",
        "alpha": float(ridge.alpha),
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "coef": ridge.coef_.tolist(),
        "intercept": float(ridge.intercept_),
    }
    path = Path(folder) / MODEL_FILE
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(weights, sort_keys=True) + "\n", encoding="utf-8")
    return path


class ModelFileError(ValueError):
    """The photo model file is missing or does not agree with manifest.json."""


def _refuse_constant(name: str):
    """JSON has no NaN, Infinity or -Infinity, but json.loads accepts them."""
    raise ValueError(f"{name} is not valid JSON")


def read_manifest(manifest_path: Path) -> dict:
    """Return manifest.json as a dict with the fields file, sha256 and version.

    Raise ModelFileError when the manifest is missing, is not valid JSON, is not an object or
    does not have one of the fields.
    """
    if not manifest_path.is_file():
        raise ModelFileError(f"The manifest {manifest_path} is missing")
    try:
        text = manifest_path.read_text(encoding="utf-8")
        manifest = json.loads(text, parse_constant=_refuse_constant)
    except (ValueError, RecursionError) as error:  # Also JSONDecodeError and UnicodeDecodeError.
        raise ModelFileError(f"{manifest_path}: invalid JSON") from error
    if not isinstance(manifest, dict):
        raise ModelFileError(f"{manifest_path}: expected a JSON object")
    for name in ("file", "sha256", "version"):
        if name not in manifest:
            raise ModelFileError(f"{manifest_path}: missing field {name}")
    return manifest


def load_model(path: Path) -> dict:
    """Return the weights only when the file agrees with manifest.json in the same folder.

    The file name, the SHA-256 and the version must be those of the manifest. Each load of the
    photo model uses this function. The caller catches ModelFileError and uses the fallback advice.
    """
    path = Path(path)
    manifest_path = path.parent / "manifest.json"
    manifest = read_manifest(manifest_path)
    if path.name != manifest["file"]:
        raise ModelFileError(f"{path}: expected the file {manifest['file']} of {manifest_path}")
    if not path.is_file():
        raise ModelFileError(f"The photo model file {path} is missing")
    actual = sha256_of(path)
    if actual != manifest["sha256"]:
        raise ModelFileError(f"{path}: expected SHA-256 {manifest['sha256']}, actual {actual}")
    weights = json.loads(path.read_text(encoding="utf-8"))
    if weights.get("version") is None:
        raise ModelFileError(f"{path}: the weights have no version")
    if weights.get("version") != manifest["version"]:
        expected, found = manifest["version"], weights.get("version")
        raise ModelFileError(f"{path}: expected version {expected}, actual {found}")
    return weights


def predict_from_file(path: Path, x: np.ndarray) -> np.ndarray:
    """Predict with the checked model file (load_model), without scikit-learn."""
    w = load_model(path)
    z = (np.asarray(x, dtype=float) - np.array(w["mean"])) / np.array(w["scale"])
    return z @ np.array(w["coef"]) + w["intercept"]


def write_manifest(folder: Path, model_path: Path, table: pd.DataFrame, facts: dict) -> Path:
    """Write manifest.json: the version, the SHA-256, the pretrained model and the metrics."""
    metrics = {row.pop("model"): row for row in table.round(3).to_dict("records")}
    manifest = {
        "version": MODEL_VERSION,
        "file": Path(model_path).name,
        "sha256": sha256_of(model_path),
        "pretrained": PRETRAINED,
        "seed": SEED,
        "test_metrics": metrics,
    } | facts
    path = Path(folder) / "manifest.json"
    path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return path
