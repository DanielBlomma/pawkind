"""The CLS arrays must not keep earlier full ONNX outputs alive."""

import weakref
from pathlib import Path

import numpy as np
import onnxruntime

import photo_model


def test_embed_releases_the_full_output_before_the_next_batch(monkeypatch):
    refs, alive, expected = [], [], []

    class Session:
        def __init__(self, *args, **kwargs):
            pass

        def run(self, names, feed):
            alive.append(sum(ref() is not None for ref in refs))
            count = len(feed["pixel_values"])
            output = np.full((count, 257, 384), len(refs) + 0.25, dtype=np.float32)
            refs.append(weakref.ref(output))
            expected.append(output[:, 0].copy())
            return [output]

    monkeypatch.setattr(onnxruntime, "InferenceSession", Session)
    monkeypatch.setattr(photo_model, "pixels", lambda path: np.zeros((3, 4, 4), dtype=np.float32))
    result = photo_model.embed([Path(str(i)) for i in range(5)], Path("fake.onnx"), batch=2)
    np.testing.assert_array_equal(result, np.concatenate(expected).astype(np.float64))
    assert result.dtype == np.float64 and result.shape == (5, 384)
    assert alive == [0, 0, 0], f"Earlier full outputs still alive: {alive}"
