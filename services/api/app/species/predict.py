"""The prediction steps of the cat or dog model of notebook 06, for one photo or many.

The notebooks and the API use this module, so it imports only numpy and Pillow.
services/api/app/species/predict.py is a copy of this file; an API test keeps the two the same.
"""

import os
from typing import IO, Any

import numpy as np
from PIL import Image

RESIZE, CROP = 256, 224  # As preprocessor_config.json of the ONNX repo.
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def pixels(source: str | os.PathLike[str] | IO[bytes], max_pixels: int | None = None) -> np.ndarray:
    """RGB, shortest edge 256 (bicubic), center crop 224, scale to 0..1, ImageNet mean and std.

    source is a path or a binary file object. With max_pixels, raise ValueError before the
    decode when the photo or the resized photo has more pixels.
    """
    with Image.open(source) as opened:
        width, height = opened.size
        long = int(RESIZE * max(width, height) / min(width, height))  # int, as transformers does.
        if max_pixels is not None and max(width * height, RESIZE * long) > max_pixels:
            raise ValueError(f"The photo of {width} x {height} pixels is too large")
        image = opened.convert("RGB")
    size = (RESIZE, long) if width <= height else (long, RESIZE)
    image = image.resize(size, Image.Resampling.BICUBIC)
    left, top = (image.width - CROP) // 2, (image.height - CROP) // 2
    image = image.crop((left, top, left + CROP, top + CROP))
    x = np.asarray(image, dtype=np.float32) / 255
    result: np.ndarray = ((x - MEAN) / STD).transpose(2, 0, 1)
    return result


def cls_embedding(session: Any, x: np.ndarray) -> np.ndarray:
    """The CLS embedding (float64) of each pixel array of x, from an onnxruntime session.

    The copy does not keep the full ONNX output alive.
    """
    result: np.ndarray = session.run(None, {"pixel_values": x})[0][:, 0].astype(np.float64)
    return result


def cat_probability(weights: dict[str, Any], x: np.ndarray) -> np.ndarray:
    """The probability of cat for each embedding, from the weights of the model file."""
    z = (np.asarray(x, dtype=float) - np.array(weights["mean"])) / np.array(weights["scale"])
    result: np.ndarray = 1 / (1 + np.exp(-(z @ np.array(weights["coef"]) + weights["intercept"])))
    return result


def cat_or_dog(gate: dict[str, Any], x: np.ndarray) -> np.ndarray:
    """True for each embedding that the gate file accepts as a photo of a cat or a dog (B-173).

    The gate has the same logistic form as the species model, with its own threshold.
    """
    result: np.ndarray = cat_probability(gate, x) >= gate["threshold"]
    return result
