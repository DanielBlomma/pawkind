"""Load the bot model of notebook 05 when the API starts (B-72).

bot-manifest.json and the model file are byte copies of ml/models, because the API image has no
ml folder. The API uses the model only when the SHA-256 of the file agrees with the manifest.
Else it flags no session, logs one line and keeps running.
"""

import json
import logging
from pathlib import Path

from app.bot.predict import Model, load_model

MANIFEST = Path(__file__).parent / "bot-manifest.json"
logger = logging.getLogger(__name__)


def load(manifest_path: Path) -> Model | None:
    """The model with the threshold of the manifest, or None when the API must flag nothing."""
    try:
        manifest = json.loads(manifest_path.read_text())
        model = load_model(manifest_path.parent / manifest["file"], manifest["sha256"])
        return model | {"threshold": float(manifest["threshold"])}
    except (OSError, ValueError, KeyError, TypeError) as error:
        logger.error("The bot model was not loaded: %s. No session gets a flag.", error)
        return None


MODEL = load(MANIFEST)
