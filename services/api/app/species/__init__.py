"""The cat or dog model of notebook 06 (B-141). It only suggests the type of a new campaign.

The shelter can always change the suggestion. predict.py is a copy of
ml/notebooks/species_predict.py; a test keeps the two files the same.
"""

import hashlib
import io
import json
import logging
import math
import os
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Literal

import numpy as np

from app.species.predict import cat_or_dog, cat_probability, cls_embedding, pixels

MANIFEST = "species-manifest.json"
ONNX_FILE = "dinov2-small.onnx"
# The form sends a copy of 640 px. A larger photo gives no suggestion, to limit the memory: a decode
# of 40 million pixels needs up to 620 MB (B-166).
MAX_PIXELS = 4_000_000
# The manifest in ml/models, which notebook 06 writes. In the API image this path is
# /ml/models/species-manifest.json, which does not exist, thus the image has no model.
DEFAULT_MANIFEST = (Path(__file__).parent / "../../../../ml/models" / MANIFEST).resolve()

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class Model:
    weights: dict[str, Any]
    session: Any  # An onnxruntime InferenceSession.
    gate: dict[str, Any]  # The cat or dog gate (B-173): a photo that it refuses gets no suggestion.


@dataclass(frozen=True)
class Suggestion:
    species: Literal["cat", "dog"]
    confidence: float  # The probability of the species: 0.5 to 1.


def paths() -> tuple[Path, Path | None, Path | None]:
    """The manifest, the weights file and the ONNX file from the settings.

    SPECIES_MANIFEST_PATH (default: the manifest of ml/models), SPECIES_MODEL_PATH (default: the
    file that the manifest names) and SPECIES_ONNX_PATH (default: dinov2-small.onnx). Each default
    file is in the folder of the manifest.
    """
    manifest = os.environ.get("SPECIES_MANIFEST_PATH") or DEFAULT_MANIFEST
    model = os.environ.get("SPECIES_MODEL_PATH")
    onnx = os.environ.get("SPECIES_ONNX_PATH")
    return Path(manifest), Path(model) if model else None, Path(onnx) if onnx else None


def checked_bytes(path: Path, sha256: str) -> bytes:
    """The bytes of the file. Raise ValueError when its SHA-256 is not the expected value."""
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != sha256:
        raise ValueError(f"The SHA-256 of {path} is not {sha256}")
    return data


def number(value: object) -> bool:
    """True for a JSON number (int or float, not bool) that is finite."""
    return isinstance(value, int | float) and not isinstance(value, bool) and math.isfinite(value)


def check_gate(gate: dict[str, Any], size: int) -> None:
    """Raise ValueError when a value of the gate file is missing or invalid.

    mean, scale and coef must each have size values (the size of the species model), and each
    scale value must be above 0.
    """
    vectors = [gate.get(key) for key in ("mean", "scale", "coef")]
    if not (
        isinstance(gate.get("version"), str)
        and gate["version"]
        and number(gate.get("threshold"))
        and 0 <= gate["threshold"] <= 1
        and number(gate.get("intercept"))
        and all(isinstance(v, list) and len(v) == size and all(map(number, v)) for v in vectors)
        and all(value > 0 for value in gate["scale"])
    ):
        raise ValueError("The species gate file has a missing or invalid value")


def load_gate(manifest_path: Path, manifest: dict[str, Any], size: int) -> dict[str, Any]:
    """The gate file that the manifest names, in the folder of the manifest (B-173).

    Raise KeyError or ValueError when the manifest has no gate, when a value of the file is
    missing or invalid, or when the SHA-256, the version or the threshold of the file does not
    agree with the manifest. A bool in the manifest never agrees.
    """
    entry = manifest["gate"]
    gate: dict[str, Any] = json.loads(
        checked_bytes(manifest_path.parent / entry["file"], entry["sha256"])
    )
    check_gate(gate, size)
    for key in ("version", "threshold"):
        if gate[key] != entry[key] or isinstance(entry[key], bool):
            raise ValueError(
                f"The {key} {gate[key]!r} of the species gate file does not agree "
                f"with the {key} {entry[key]!r} of the manifest"
            )
    return gate


def load(
    manifest_path: Path,
    model_path: Path | None = None,
    onnx_path: Path | None = None,
    manifest_sha256: str | None = None,
) -> Model | None:
    """The model of the manifest, or None with one log message when a file does not agree.

    The gate is part of the model, thus a manifest with no valid gate gives no model. With
    manifest_sha256, the manifest file must have this SHA-256 (B-166): on staging, the manifest
    comes from the bucket and must be the committed manifest.
    """
    try:
        manifest = json.loads(
            checked_bytes(manifest_path, manifest_sha256)
            if manifest_sha256
            else manifest_path.read_bytes()
        )
        weights = json.loads(
            checked_bytes(model_path or manifest_path.parent / manifest["file"], manifest["sha256"])
        )
        if weights.get("version") != manifest["version"]:
            raise ValueError(
                f"The version {weights.get('version')!r} of the species model file does not agree "
                f"with the version {manifest['version']!r} of the manifest"
            )
        gate = load_gate(manifest_path, manifest, len(weights["coef"]))
        onnx = checked_bytes(
            onnx_path or manifest_path.parent / ONNX_FILE, manifest["pretrained"]["sha256"]
        )
        import onnxruntime as ort

        ort.set_default_logger_severity(3)
        session = ort.InferenceSession(onnx, providers=["CPUExecutionProvider"])
    except Exception as error:  # Also the errors of onnxruntime. The API starts without a model.
        log.warning("No species model, so no type is suggested: %s", error)
        return None
    return Model(weights, session, gate)


MODEL = load(*paths(), os.environ.get("SPECIES_MANIFEST_SHA256"))
# One photo at a time, because Cloud Run stops an API that uses more than its memory limit (B-166).
ONE_PHOTO = threading.Lock()


def suggest(photo: bytes) -> Suggestion | None:
    """Cat or dog with its probability for one photo. None with no model or an unclear result.

    None with no log when the gate says that the photo shows no cat or dog (B-173). It never
    raises: an error gives None and one log message. It does not wait for another photo, because a
    request that waits stops the other routes: then it also gives None and one log message.
    """
    if MODEL is None:
        return None
    if not ONE_PHOTO.acquire(blocking=False):
        log.warning("No species suggestion for the photo: the API reads another photo now")
        return None
    try:
        x = cls_embedding(MODEL.session, pixels(io.BytesIO(photo), MAX_PIXELS)[np.newaxis])
        if not cat_or_dog(MODEL.gate, x)[0]:
            return None
        p = float(cat_probability(MODEL.weights, x)[0])
        if not math.isfinite(p):
            raise ValueError(f"The probability of cat is {p}")
    except Exception as error:  # A photo that Pillow cannot read, or a wrong model file.
        log.warning("No species suggestion for the photo: %s", error)
        return None
    finally:
        ONE_PHOTO.release()
    return Suggestion("cat", p) if p >= 0.5 else Suggestion("dog", 1 - p)
