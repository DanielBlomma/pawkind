"""Predict the adoption wait with the model file of notebook 04.

The API uses this module, so it imports only the Python standard library (no numpy).
The model is a ridge regression on the TF-IDF of the story and a few scaled numbers.
The class cut points turn its score into an AdoptionSpeed class from 0 to 4.
"""

import bisect
import hashlib
import json
import math
import re
from collections import Counter
from pathlib import Path

# The default token pattern of scikit-learn TfidfVectorizer, on lowercase text.
TOKEN = re.compile(r"(?u)\b\w\w+\b")


def load_model(path: Path, sha256: str) -> dict:
    """Read the model file. Raise ValueError when its SHA-256 is not the manifest value."""
    data = Path(path).read_bytes()
    if hashlib.sha256(data).hexdigest() != sha256:
        raise ValueError("The SHA-256 of the adoption model file does not agree with the manifest")
    return json.loads(data)


def features(
    species: str, age_months: float, photos: int, photo_score: float | None = None
) -> dict[str, float | None]:
    """The numbers of one animal. species is "cat" or "dog"."""
    return {
        "is_cat": float(species == "cat"),
        "log_age": math.log1p(age_months),
        "log_photos": math.log1p(photos),
        "photo_score": photo_score,
    }


def text_score(model: dict, story: str | None) -> float:
    """The part of the score from the story: sublinear TF-IDF, l2 norm, ridge coefficients."""
    counts = Counter(TOKEN.findall((story or "").lower()))
    terms = model["terms"]
    weights = {t: (1 + math.log(n)) * terms[t][0] for t, n in counts.items() if t in terms}
    norm = math.sqrt(sum(w * w for w in weights.values()))
    return sum(w * terms[t][1] for t, w in weights.items()) / norm if norm else 0.0


def predict_score(
    model: dict,
    species: str,
    age_months: float,
    story: str | None,
    photos: int,
    photo_score: float | None = None,
) -> float:
    """The ridge score. A higher score is a longer wait. A missing photo score gets the fill."""
    values = features(species, age_months, photos, photo_score)
    if values["photo_score"] is None:
        values["photo_score"] = model.get("photo_score_fill")
    columns = zip(model["dense"], model["mean"], model["scale"], model["dense_coef"], strict=True)
    dense = sum((values[name] - mean) / scale * coef for name, mean, scale, coef in columns)
    return model["intercept"] + dense + text_score(model, story)


def predict_class(model: dict, *args, **kwargs) -> int:
    """The AdoptionSpeed class (0 to 4): the number of cut points below the score."""
    return bisect.bisect_left(model["cuts"], predict_score(model, *args, **kwargs))


def is_high_wait(model: dict, *args, **kwargs) -> bool:
    """True when the predicted class is the high-wait class of the model file or higher."""
    return predict_class(model, *args, **kwargs) >= model["high_wait_class"]
