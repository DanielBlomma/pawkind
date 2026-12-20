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
from typing import Any

Model = dict[str, Any]

# The default token pattern of scikit-learn TfidfVectorizer, on lowercase text.
TOKEN = re.compile(r"(?u)\b\w\w+\b")


def load_model(path: Path, sha256: str) -> Model:
    """Read the model file. Raise ValueError when its SHA-256 is not the manifest value."""
    data = Path(path).read_bytes()
    if hashlib.sha256(data).hexdigest() != sha256:
        raise ValueError("The SHA-256 of the adoption model file does not agree with the manifest")
    model: Model = json.loads(data)
    return model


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


def text_score(model: Model, story: str | None) -> float:
    """The part of the score from the story: sublinear TF-IDF, l2 norm, ridge coefficients."""
    counts = Counter(TOKEN.findall((story or "").lower()))
    terms = model["terms"]
    weights = {t: (1 + math.log(n)) * terms[t][0] for t, n in counts.items() if t in terms}
    norm = math.sqrt(sum(w * w for w in weights.values()))
    return sum(w * terms[t][1] for t, w in weights.items()) / norm if norm else 0.0


def predict_score(
    model: Model,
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
    dense: float = sum((values[name] - mean) / scale * coef for name, mean, scale, coef in columns)
    score: float = model["intercept"] + dense + text_score(model, story)
    return score


def predict_class(
    model: Model,
    species: str,
    age_months: float,
    story: str | None,
    photos: int,
    photo_score: float | None = None,
) -> int:
    """The AdoptionSpeed class (0 to 4): the number of cut points below the score."""
    score = predict_score(model, species, age_months, story, photos, photo_score)
    return bisect.bisect_left(model["cuts"], score)


def is_high_wait(
    model: Model,
    species: str,
    age_months: float,
    story: str | None,
    photos: int,
    photo_score: float | None = None,
) -> bool:
    """True when the predicted class is the high-wait class of the model file or higher."""
    animal = (species, age_months, story, photos, photo_score)
    return predict_class(model, *animal) >= int(model["high_wait_class"])
