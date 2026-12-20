"""The metrics, the verdict and the manifest of notebook 03, with synthetic numbers only."""

import json
import re
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from PIL import Image

from photo_model import (
    MODEL_FILE,
    MODEL_VERSION,
    PRETRAINED,
    bootstrap_scores,
    embed,
    extremes,
    photo_model,
    pick_alpha,
    pixels,
    predict_from_file,
    results_table,
    save_model,
    sha256_of,
    subgroup_table,
    verdict,
    write_manifest,
)

MODELS = Path(__file__).resolve().parents[1] / "models"
rng = np.random.default_rng(3)


def data(n=600, features=20, noise=5.0, seed=1):
    r = np.random.default_rng(seed)
    x = r.normal(size=(n, features))
    return x, x @ r.normal(size=features) * 3 + 40 + r.normal(0, noise, n)


def test_bootstrap_gives_the_point_values_and_an_interval_around_them():
    y = rng.uniform(1, 100, 500)
    pred = y + rng.normal(0, 10, 500)
    result = bootstrap_scores(y, pred)
    error = pred - y
    assert result["n"] == 500
    assert result["rmse"] == pytest.approx(np.sqrt(np.mean(error**2)))
    assert result["mae"] == pytest.approx(np.mean(np.abs(error)))
    for name in ("rmse", "mae"):
        assert result[f"{name}_low"] < result[name] < result[f"{name}_high"]
    assert result == bootstrap_scores(y, pred)
    assert result != bootstrap_scores(y, pred, seed=7)


def test_the_interval_is_narrower_with_more_rows():
    def width(n):
        y = rng.uniform(1, 100, n)
        r = bootstrap_scores(y, y + rng.normal(0, 10, n))
        return r["rmse_high"] - r["rmse_low"]

    assert width(4000) < width(100)


def test_the_bootstrap_draws_the_same_rows_for_each_model():
    y = rng.uniform(1, 100, 300)
    table = results_table(y, {"a": y + 3, "b": y - 3})
    assert table["model"].tolist() == ["a", "b"]
    assert table.loc[0, "rmse_low"] == table.loc[1, "rmse_low"] == 3


def test_pick_alpha_uses_the_validation_rows_and_picks_the_lowest_rmse():
    x, y = data()
    alphas = [0.01, 1, 1e6]
    alpha, table = pick_alpha(x[:400], y[:400], x[400:], y[400:], alphas)
    assert table["alpha"].tolist() == alphas
    assert alpha == alphas[int(table["validation rmse"].idxmin())]
    assert alpha != 1e6  # A huge penalty predicts the mean only.
    # Validation scores with no relation to x: the penalty that predicts the mean wins.
    noise = np.random.default_rng(9).normal(40, 20, 200)
    assert pick_alpha(x[:400], y[:400], x[400:], noise, alphas)[0] == 1e6


def row(model, rmse, low, high):
    return {"model": model, "n": 100, "rmse": rmse, "rmse_low": low, "rmse_high": high}


def test_verdict_better_and_the_intervals_do_not_overlap():
    table = pd.DataFrame([row("mean", 21, 20, 22), row("meta", 21.1, 20, 22), row("p", 18, 17, 19)])
    result = verdict(table, "p")
    assert result["better"] and not result["intervals_overlap"]
    assert result["best_baseline"] == "mean"
    assert result["text"].startswith("The photo model is better than the best baseline")
    assert "do not overlap" in result["text"]


def test_verdict_better_but_the_intervals_overlap():
    table = pd.DataFrame([row("mean", 21, 20, 22), row("p", 20.9, 19.9, 21.9)])
    result = verdict(table, "p")
    assert result["better"] and result["intervals_overlap"]
    assert "overlap, so the difference can be chance" in result["text"]


@pytest.mark.parametrize("rmse", [21.0, 21.5])
def test_verdict_says_in_plain_words_when_the_model_is_not_better(rmse):
    table = pd.DataFrame(
        [row("mean", 21.2, 20, 22), row("meta", 21, 20, 22), row("p", rmse, 20, 23)]
    )
    result = verdict(table, "p")
    assert not result["better"] and result["best_baseline"] == "meta"
    assert result["text"].startswith("The photo model is NOT better than the best baseline")
    assert "Use the best baseline, not the photo model." in result["text"]


def test_extremes_gives_the_largest_and_the_smallest_absolute_errors():
    error = pd.Series([0.5, -9, 3, 0, 7, -1], index=list("abcdef"))
    largest, smallest = extremes(error, 2)
    assert list(largest) == ["b", "e"] and list(smallest) == ["d", "a"]


def test_subgroup_table_gives_n_rmse_and_mae_for_each_flag_value():
    flags = pd.DataFrame({"Blur": [0, 0, 1, 1], "Human": [0, 0, 0, 0]}, index=list("abcd"))
    y = pd.Series([10.0, 20, 30, 40], index=flags.index)
    table = subgroup_table(flags, y, {"m": y + pd.Series([1.0, -1, 3, -4], index=flags.index)})
    blur = table[table.flag == "Blur"].set_index("value")
    assert blur["n"].tolist() == [2, 2]
    assert blur.loc[0, "m RMSE"] == pytest.approx(1) and blur.loc[1, "m MAE"] == pytest.approx(3.5)
    human = table[table.flag == "Human"].set_index("value")
    assert human.loc[1, "n"] == 0 and np.isnan(human.loc[1, "m RMSE"])


def test_the_saved_model_file_gives_the_same_predictions_and_the_same_bytes(tmp_path):
    x, y = data()
    model = photo_model(10.0).fit(x, y)
    path = save_model(model, tmp_path / "a")
    assert path.name == MODEL_FILE == f"photo-ridge-{MODEL_VERSION}.weights.json"
    write_manifest(path.parent, path, results_table(y, {"p": model.predict(x)}), {})
    assert predict_from_file(path, x) == pytest.approx(model.predict(x), abs=1e-9)
    again = save_model(photo_model(10.0).fit(x, y), tmp_path / "b")
    assert sha256_of(path) == sha256_of(again)
    assert json.loads(path.read_text())["version"] == MODEL_VERSION


def test_the_manifest_has_the_version_the_hash_the_pretrained_model_and_the_metrics(tmp_path):
    x, y = data()
    path = save_model(photo_model(10.0).fit(x, y), tmp_path)
    table = results_table(y, {"mean score": np.full(len(y), y.mean()), "p": y + 1})
    manifest = write_manifest(tmp_path, path, table, {"alpha": 10.0})
    content = json.loads(manifest.read_text())
    assert content["version"] == MODEL_VERSION and content["file"] == MODEL_FILE
    assert content["sha256"] == sha256_of(path)
    assert content["pretrained"] == PRETRAINED and content["alpha"] == 10.0
    assert set(content["test_metrics"]) == {"mean score", "p"}
    assert content["test_metrics"]["p"]["rmse"] == 1.0
    path.write_text("changed")
    assert content["sha256"] != sha256_of(path)


def test_the_committed_manifest_is_complete():
    content = json.loads((MODELS / "manifest.json").read_text())
    assert content["version"] == MODEL_VERSION and content["file"] == MODEL_FILE
    assert re.fullmatch(r"[0-9a-f]{64}", content["sha256"])
    assert content["pretrained"] == PRETRAINED and PRETRAINED["license"] == "Apache-2.0"
    assert len(content["test_metrics"]) == 3
    for metrics in content["test_metrics"].values():
        for name in ("rmse", "mae"):
            assert metrics[f"{name}_low"] <= metrics[name] <= metrics[f"{name}_high"]
    assert isinstance(content["verdict"]["better"], bool) and content["verdict"]["text"]


def test_pixels_gives_a_normalized_224_by_224_rgb_array(tmp_path):
    path = tmp_path / "wide.png"
    Image.new("L", (600, 300), 255).save(path)
    x = pixels(path)
    assert x.shape == (3, 224, 224) and x.dtype == np.float32
    assert x[:, 0, 0] == pytest.approx(
        (1 - np.array([0.485, 0.456, 0.406])) / [0.229, 0.224, 0.225]
    )


@pytest.mark.parametrize(("size", "resized"), [((350, 201), (445, 256)), ((201, 350), (256, 445))])
def test_pixels_resizes_the_shortest_edge_to_256_as_transformers_does(tmp_path, size, resized):
    path = tmp_path / "photo.png"
    Image.new("RGB", size).save(path)
    seen = []
    original = Image.Image.resize

    def spy(image, new_size, *args, **kwargs):
        seen.append(tuple(new_size))
        return original(image, new_size, *args, **kwargs)

    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(Image.Image, "resize", spy)
        pixels(path)
    assert seen == [resized]


def test_the_model_file_agrees_with_the_model_on_the_embeddings_of_embed(tmp_path, monkeypatch):
    """ONNX Runtime gives float32. In float32 the model and the file differ by about 3e-5."""
    import onnxruntime

    tokens = np.random.default_rng(5).normal(0, 0.05, (40, 257, 384)).astype(np.float32)

    class Session:
        def __init__(self, *args, **kwargs):
            self.done = 0

        def run(self, names, feed):
            count = len(feed["pixel_values"])
            self.done += count
            return [tokens[self.done - count : self.done]]

    monkeypatch.setattr(onnxruntime, "InferenceSession", Session)
    for i in range(40):
        Image.new("RGB", (300, 260), (i, 2 * i, 3 * i)).save(tmp_path / f"{i}.png")
    x = embed([tmp_path / f"{i}.png" for i in range(40)], tmp_path / "model.onnx", batch=16)
    assert x.dtype == np.float64 and x.shape == (40, 384)
    assert x == pytest.approx(tokens[:, 0].astype(np.float64))
    y = x @ np.random.default_rng(6).normal(size=384) * 300 + 40
    model = photo_model(0.1).fit(x, y)
    path = save_model(model, tmp_path)
    write_manifest(tmp_path, path, results_table(y, {"p": model.predict(x)}), {})
    assert abs(predict_from_file(path, x) - model.predict(x)).max() < 1e-6
