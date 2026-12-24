"""The cat or dog gate of notebook 06 (B-173): does a photo show a cat or a dog at all?

The species model knows only cat and dog, so a car photo can get "dog". The gate is a second
logistic regression on the same DINOv2 small CLS embedding. Only open-licensed Wikimedia
Commons photos fit and tune it (ml/species-gate/photos.csv). The tests in
ml/tests/test_species_gate.py use synthetic numbers and the committed files.
"""

import email.utils
import hashlib
import json
import os
import re
import tempfile
import time
import urllib.error
import urllib.request
from datetime import UTC, datetime
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

from photo_model import PRETRAINED, sha256_of
from species_predict import cat_or_dog, cat_probability

GATE_VERSION = "1.0.0"
GATE_FILE = f"species-gate-{GATE_VERSION}.json"
CATALOG = "photos.csv"
COLUMNS = ["set", "label", "category", "title", "source", "url", "sha256", "author", "licence"]
COLUMNS += ["licence_url"]
LABELS = {"cat", "dog", "other"}
OPEN_LICENCE = re.compile(r"^(CC0|Public domain|CC BY(-SA)? (2\.0|2\.5|3\.0|4\.0))$")
VALIDATION_SHARE = 0.25
THRESHOLDS = (0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 0.99)
MIN_CONFIDENCE = 0.90  # The same as MIN_CONFIDENCE in services/api/app/species/routes.py.
USER_AGENT = {"User-Agent": "ml-notebook/1.0 (python urllib)"}
PAUSE = 1.0  # Seconds between two downloads. Commons gives HTTP 429 to fast clients.


def read_catalog(path: Path) -> pd.DataFrame:
    """The photo list, with the index file. Raise ValueError for a row that breaks a rule.

    Each row needs the set fit or test, the label cat, dog or other, and an open licence.
    """
    catalog = pd.read_csv(path, index_col="file", dtype=str, keep_default_na=False)
    if list(catalog.columns) != COLUMNS or not catalog.index.is_unique:
        raise ValueError(f"{path.name} must have the columns file, {', '.join(COLUMNS)}")
    for column, rule in (
        ("set", lambda v: v in {"fit", "test"}),
        ("label", lambda v: v in LABELS),
        ("licence", lambda v: bool(OPEN_LICENCE.match(v))),
        ("author", bool),
    ):
        bad = catalog.index[~catalog[column].map(rule)]
        if len(bad):
            raise ValueError(f"{path.name}: the {column} of {bad[0]} is not allowed")
    return catalog


def photo_paths(catalog: pd.DataFrame, gate_dir: Path, data_dir: Path) -> pd.Series:
    """The path of each photo: a test photo is in git (gate_dir/test), a fit photo in data_dir."""
    folders = catalog["set"].map({"test": Path(gate_dir) / "test", "fit": Path(data_dir)})
    paths = [folder / name for folder, name in zip(folders, catalog.index, strict=True)]
    return pd.Series(paths, catalog.index)


def retry_delay(header: str | None, attempt: int) -> float:
    """The seconds to wait after HTTP 429: Retry-After in seconds or as an HTTP date.

    A missing or invalid header gives 30 seconds for each attempt.
    """
    if header and re.fullmatch(r"[0-9]+", header.strip()):
        return float(header)
    try:
        when = email.utils.parsedate_to_datetime(header or "")
    except (TypeError, ValueError):
        return 30.0 * (attempt + 1)
    when = when if when.tzinfo else when.replace(tzinfo=UTC)
    return max(0.0, (when - datetime.now(UTC)).total_seconds())


def download(url: str, target: Path, sha256: str, tries: int = 5) -> None:
    """Write the bytes of url to target. Wait and try again after HTTP 429.

    Raise ValueError when the bytes do not have the SHA-256 sha256, before the write.
    """
    for attempt in range(tries):
        try:
            request = urllib.request.Request(url, headers=USER_AGENT)
            with urllib.request.urlopen(request, timeout=60) as answer:
                data = answer.read()
            break
        except urllib.error.HTTPError as error:
            if error.code != 429 or attempt == tries - 1:
                raise
            time.sleep(retry_delay(error.headers.get("Retry-After"), attempt))
    if hashlib.sha256(data).hexdigest() != sha256:
        raise ValueError(f"The SHA-256 of the download of {target.name} does not agree")
    with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as partial:
        partial.write(data)
    os.replace(partial.name, target)


def ensure_photos(catalog: pd.DataFrame, paths: pd.Series) -> None:
    """Download each missing fit photo. Raise ValueError when a photo is missing or changed.

    A test photo is never downloaded, because git keeps it.
    """
    for name, path in paths.items():
        if not path.is_file() and catalog.at[name, "set"] == "fit":
            path.parent.mkdir(parents=True, exist_ok=True)
            download(catalog.at[name, "url"], path, catalog.at[name, "sha256"])
            time.sleep(PAUSE)
        if not path.is_file():
            raise ValueError(f"The gate photo {name} is missing")
        if sha256_of(path) != catalog.at[name, "sha256"]:
            raise ValueError(f"The SHA-256 of the gate photo {name} does not agree with {CATALOG}")


def gate_split(labels: pd.Series, seed: int) -> pd.Series:
    """train or validation for each fit photo: 25 % validation, stratified by label."""
    _, validation = train_test_split(
        labels.index, test_size=VALIDATION_SHARE, stratify=labels, random_state=seed
    )
    return pd.Series(np.where(labels.index.isin(validation), "validation", "train"), labels.index)


def pick_threshold(p_val, is_pet_val, thresholds=THRESHOLDS) -> tuple[float, pd.DataFrame]:
    """The smallest threshold that lets no validation "other" photo pass.

    Raise ValueError when no threshold does this, because then the gate is not safe.
    """
    p, pet = np.asarray(p_val), np.asarray(is_pet_val, dtype=bool)
    table = pd.DataFrame(
        {
            "threshold": thresholds,
            "other photos that pass": [int((p[~pet] >= t).sum()) for t in thresholds],
            "cat or dog photos that pass": [float((p[pet] >= t).mean()) for t in thresholds],
        }
    )
    safe = table.loc[table["other photos that pass"] == 0, "threshold"]
    if safe.empty:
        raise ValueError("No threshold stops all validation photos that are not cats or dogs")
    return float(safe.min()), table


def save_gate(model: Pipeline, threshold: float, folder: Path) -> Path:
    """Write the scaler, the logistic regression and the threshold as JSON (no pickle)."""
    scaler, logreg = model.named_steps["standardscaler"], model.named_steps["logisticregression"]
    gate = {
        "version": GATE_VERSION,
        "pretrained": PRETRAINED["name"],
        "revision": PRETRAINED["revision"],
        "embedding": "CLS token of last_hidden_state",
        "classes": ["other", "cat or dog"],
        "alpha": float(logreg.alpha),
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "coef": logreg.coef_[0].tolist(),
        "intercept": float(logreg.intercept_[0]),
        "threshold": threshold,
    }
    path = Path(folder) / GATE_FILE
    path.write_text(json.dumps(gate, sort_keys=True) + "\n", encoding="utf-8")
    return path


def suggested(gate: dict, weights: dict, x: np.ndarray) -> np.ndarray:
    """True for each embedding that gets a suggestion: the gate passes, and the species
    confidence is at least MIN_CONFIDENCE, as in the API."""
    p = cat_probability(weights, x)
    return cat_or_dog(gate, x) & (np.maximum(p, 1 - p) >= MIN_CONFIDENCE)
