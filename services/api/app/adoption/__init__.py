"""The adoption-wait model of notebook 04 (B-71). It only gives the label "Needs extra help".

The model never hides, removes or moves a campaign. predict.py is a copy of
ml/notebooks/adoption_predict.py; a test keeps the two files the same.
"""

import json
import logging
import math
from pathlib import Path
from typing import Any

from app.adoption.predict import Model, is_high_wait, load_model

MANIFEST = "adoption-manifest.json"
# The folder ml/models that notebook 04 writes. In the API image it is /ml/models, which does
# not exist, thus the image has no model.
MODEL_DIR = (Path(__file__).parent / "../../../../ml/models").resolve()

log = logging.getLogger(__name__)


def load(folder: Path) -> Model | None:
    """The model of the manifest in folder, or None with one log message when it does not agree."""
    try:
        manifest = json.loads((folder / MANIFEST).read_text(encoding="utf-8"))
        model = load_model(folder / manifest["file"], manifest["sha256"])
        if model.get("version") != manifest["version"]:
            raise ValueError(
                f"The version {model.get('version')!r} of the adoption model file does not agree "
                f"with the version {manifest['version']!r} of the manifest"
            )
    except (OSError, ValueError, KeyError, TypeError) as error:
        log.warning("No adoption-wait model, so no campaign has the label: %s", error)
        return None
    return model


MODEL = load(MODEL_DIR)


def neutral_age(model: Model) -> float:
    """The animal records have no age, so use the mean age of the model: it adds nothing."""
    dense: list[str] = model["dense"]
    return math.expm1(model["mean"][dense.index("log_age")]) if "log_age" in dense else 0.0


def needs_extra_help(species: str, story: dict[str, Any] | None, image: str | None) -> bool:
    """True when the model predicts a high wait for the animal. False with no model."""
    if MODEL is None:
        return False
    text = (story or {}).get("en", "")
    return is_high_wait(MODEL, species, neutral_age(MODEL), text, 1 if image else 0)
