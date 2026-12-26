"""Split, rule baseline, model, threshold, metrics and files of the bot model (notebook 05)."""

import hashlib
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

from bot_predict import FEATURES, session_features

SEED = 2024
SESSIONS = 6000
# One more log, only to measure the false positive rate on many human sessions.
CHECK_SEED = 4127
CHECK_SESSIONS = 30_000
MODEL_VERSION = "1.2.0"
MODEL_FILE = f"bot-logreg-{MODEL_VERSION}.model.json"
MAX_VALIDATION_FPR = 0.01
BOOTSTRAP_SAMPLES = 2000
# The rule baseline. The values were set before the first run, and no run changed them.
RULES = {
    "events_per_minute above": 30.0,
    "gap_cv below": 0.2,
    "repeated_amount_share at or above": 0.5,
}


def feature_table(sessions: pd.DataFrame, events: pd.DataFrame) -> pd.DataFrame:
    """One row of FEATURES for each session, in the order of sessions."""
    groups = events.groupby("session")
    agents = sessions.set_index("session")["user_agent"]
    rows = []
    for session in sessions["session"]:
        records = groups.get_group(session).to_dict("records")
        rows.append(session_features(records, agents[session]))
    return pd.DataFrame(rows, index=sessions["session"])[list(FEATURES)]


def split(labels: pd.Series, seed: int = SEED) -> pd.Series:
    """train (60 %), validation (20 %) and test (20 %), stratified by the label."""
    train, rest = train_test_split(labels.index, test_size=0.4, stratify=labels, random_state=seed)
    validation, test = train_test_split(
        rest, test_size=0.5, stratify=labels[rest], random_state=seed
    )
    parts = [pd.Series(name, index=ids) for name, ids in
             [("train", train), ("validation", validation), ("test", test)]]  # fmt: skip
    return pd.concat(parts).reindex(labels.index)


def rule_flags(x: pd.DataFrame) -> np.ndarray:
    """The rule baseline: flag a session when one rule of RULES or the automation UA is true."""
    fast = x["events_per_minute"] > RULES["events_per_minute above"]
    regular = x["gap_cv"] < RULES["gap_cv below"]  # gap_cv is 1.0 with fewer than 3 events.
    repeated = x["repeated_amount_share"] >= RULES["repeated_amount_share at or above"]
    return (fast | regular | repeated | (x["ua_automation"] == 1)).to_numpy()


def bot_model() -> Pipeline:
    return make_pipeline(StandardScaler(), LogisticRegression())


def choose_threshold(y_val, p_val, max_fpr: float = MAX_VALIDATION_FPR) -> float:
    """The lowest validation score whose flags give a validation FPR of max_fpr or less."""
    y_val, p_val = np.asarray(y_val), np.asarray(p_val)
    humans = np.sort(p_val[y_val == 0])[::-1]
    allowed = int(np.floor(max_fpr * len(humans)))  # Humans at or above the threshold.
    above = humans[allowed] if allowed < len(humans) else -np.inf
    candidates = p_val[p_val > above]
    return float(candidates.min()) if len(candidates) else float(np.nextafter(1.0, 2.0))


def rates(y, flags) -> dict[str, float]:
    """Precision, recall and the false positive rate. nan when a rate has no rows."""
    y, flags = np.asarray(y, dtype=bool), np.asarray(flags, dtype=bool)
    tp, fp = (flags & y).sum(), (flags & ~y).sum()
    with np.errstate(invalid="ignore", divide="ignore"):
        return {
            "precision": float(np.divide(tp, flags.sum())),
            "recall": float(np.divide(tp, y.sum())),
            "fpr": float(np.divide(fp, (~y).sum())),
        }


def bootstrap_rates(y, flags, samples=BOOTSTRAP_SAMPLES, seed=SEED) -> dict[str, float]:
    """rates() with a percentile bootstrap 95 % interval over the sessions.

    The same seed gives the same resampled sessions for each method.
    """
    y, flags = np.asarray(y, dtype=bool), np.asarray(flags, dtype=bool)
    rows = np.random.default_rng(seed).integers(0, len(y), (samples, len(y)))
    resampled = pd.DataFrame([rates(y[r], flags[r]) for r in rows])
    result = {"n": len(y), "bots": int(y.sum())}
    for name, point in rates(y, flags).items():
        low, high = np.nanpercentile(resampled[name], [2.5, 97.5])
        result |= {name: point, f"{name}_low": float(low), f"{name}_high": float(high)}
    return result


def save_model(model: Pipeline, threshold: float, folder: Path) -> Path:
    """Write the scaler, the coefficients and the threshold as JSON (no pickle)."""
    scaler, logistic = model.named_steps["standardscaler"], model.named_steps["logisticregression"]
    weights = {
        "version": MODEL_VERSION,
        "kind": "logistic regression on scaled features",
        "features": list(FEATURES),
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "coef": logistic.coef_[0].tolist(),
        "intercept": float(logistic.intercept_[0]),
        "threshold": threshold,
    }
    path = Path(folder) / MODEL_FILE
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(weights, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return path


def write_manifest(folder: Path, model_path: Path, threshold: float, facts: dict) -> Path:
    """Write bot-manifest.json: version, SHA-256, threshold, features, metrics and facts."""
    manifest = {
        "version": MODEL_VERSION,
        "file": Path(model_path).name,
        "sha256": hashlib.sha256(Path(model_path).read_bytes()).hexdigest(),
        "threshold": threshold,
        "features": FEATURES,
        "seed": SEED,
    } | facts
    path = Path(folder) / "bot-manifest.json"
    path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return path
