"""The adoption-wait model of notebook 04 (B-71). It only gives the label "Needs extra help".

The model never hides, removes or moves a campaign. predict.py is a copy of
ml/notebooks/adoption_predict.py; a test keeps the two files the same.
"""

import json
import logging
import math
import os
from pathlib import Path
from typing import Any

from app.adoption.age import age_months
from app.adoption.predict import Model, is_high_wait, load_model

MANIFEST = "adoption-manifest.json"
# The manifest in ml/models, which notebook 04 writes. In the API image this path is
# /ml/models/adoption-manifest.json, which does not exist, thus the image has no model.
DEFAULT_MANIFEST = (Path(__file__).parent / "../../../../ml/models" / MANIFEST).resolve()

log = logging.getLogger(__name__)


def paths() -> tuple[Path, Path | None]:
    """The manifest and the model file from ADOPTION_MANIFEST_PATH and ADOPTION_MODEL_PATH.

    Without ADOPTION_MANIFEST_PATH, the manifest of ml/models. Without ADOPTION_MODEL_PATH (None),
    the file that the manifest names, in the folder of the manifest.
    """
    manifest = os.environ.get("ADOPTION_MANIFEST_PATH") or DEFAULT_MANIFEST
    model = os.environ.get("ADOPTION_MODEL_PATH")
    return Path(manifest), Path(model) if model else None


def load(manifest_path: Path, model_path: Path | None = None) -> Model | None:
    """The model of the manifest, or None with one log message when it does not agree."""
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        path = model_path or manifest_path.parent / manifest["file"]
        model = load_model(path, manifest["sha256"])
        if model.get("version") != manifest["version"]:
            raise ValueError(
                f"The version {model.get('version')!r} of the adoption model file does not agree "
                f"with the version {manifest['version']!r} of the manifest"
            )
    except (OSError, ValueError, KeyError, TypeError) as error:
        log.warning("No adoption-wait model, so no campaign has the label: %s", error)
        return None
    return model


MODEL = load(*paths())


def neutral_age(model: Model) -> float:
    """The mean age of the model, in months: it adds nothing to the score.

    A campaign can have an optional age, which is free text of the shelter. The model uses that
    age when age_months can read it. When the age is empty, missing or unclear, it uses this one.
    """
    dense: list[str] = model["dense"]
    return math.expm1(model["mean"][dense.index("log_age")]) if "log_age" in dense else 0.0


def needs_extra_help(
    species: str, story: dict[str, Any] | None, image: str | None, age: str | None
) -> bool:
    """True when the model predicts a high wait for the animal. False with no model.

    age: the age text of the shelter, or None when the campaign has no age.
    """
    if MODEL is None:
        return False
    text = (story or {}).get("en", "")
    months = age_months(age)
    if months is None:
        months = neutral_age(MODEL)
    return is_high_wait(MODEL, species, months, text, 1 if image else 0)
