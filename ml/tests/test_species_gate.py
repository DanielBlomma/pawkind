"""The cat or dog gate of notebook 06 (B-173): unit tests, the committed files and the real photos.

The real-photo tests need the pinned DINOv2 ONNX file in ml/data/pretrained, and the last one
also the species model file in ml/models. Without them, the tests skip (as in CI).
"""

import email.message
import email.utils
import hashlib
import io
import json
import re
import subprocess
import urllib.error
from datetime import UTC, datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

import species_gate
from photo_model import PRETRAINED, embed
from species_gate import (
    COLUMNS,
    GATE_FILE,
    MIN_CONFIDENCE,
    ensure_photos,
    gate_split,
    photo_paths,
    pick_threshold,
    read_catalog,
    retry_delay,
    save_gate,
    suggested,
)
from species_model import MANIFEST_FILE, MODEL_FILE
from species_predict import cat_or_dog, cat_probability

ROOT = Path(__file__).resolve().parents[2]
GATE_DIR = ROOT / "ml/species-gate"
MODELS = ROOT / "ml/models"
ONNX = ROOT / "ml/data/pretrained/dinov2-small.onnx"
COROLLA = "File:2019 Toyota Corolla Icon Tech VVT-i Hybrid 1.8.jpg"
SOFA = "File:Sofa.jpg"
URL = "https://example.org/photo.jpg"


def row(name, part="fit", label="cat", licence="CC BY-SA 4.0", author="A", sha="0" * 64):
    values = [part, label, "c", f"File:{name}", "s", URL, sha, author, licence, ""]
    return dict(zip(["file", *COLUMNS], [name, *values], strict=True))


def write_catalog(path: Path, rows: list[dict]) -> Path:
    pd.DataFrame(rows).to_csv(path, index=False)
    return path


def committed() -> pd.DataFrame:
    return read_catalog(GATE_DIR / "photos.csv")


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def test_the_catalog_accepts_open_licences_only(tmp_path):
    good = [row(f"p{k}.jpg", licence=lic) for k, lic in enumerate(["CC0", "CC BY 2.0"])]
    good += [row("p2.jpg", licence="CC BY-SA 3.0"), row("p3.jpg", licence="Public domain")]
    assert len(read_catalog(write_catalog(tmp_path / "ok.csv", good))) == 4
    for bad in ("GFDL 1.2", "CC BY-NC 4.0", "CC BY-SA 2.0 de", "", "CC BY-ND 4.0"):
        path = write_catalog(tmp_path / "bad.csv", [*good, row("x.jpg", licence=bad)])
        with pytest.raises(ValueError, match="licence of x.jpg"):
            read_catalog(path)


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"part": "train"}, "set of x.jpg"),
        ({"label": "rabbit"}, "label of x.jpg"),
        ({"author": ""}, "author of x.jpg"),
    ],
)
def test_the_catalog_needs_a_set_a_label_and_an_author(tmp_path, change, message):
    path = write_catalog(tmp_path / "c.csv", [row("a.jpg"), row("x.jpg", **change)])
    with pytest.raises(ValueError, match=message):
        read_catalog(path)


def test_the_catalog_needs_the_columns(tmp_path):
    frame = pd.DataFrame([row("a.jpg")]).drop(columns="licence_url")
    frame.to_csv(tmp_path / "c.csv", index=False)
    with pytest.raises(ValueError, match="must have the columns"):
        read_catalog(tmp_path / "c.csv")


class FakeWeb:
    """Answers of urlopen in sequence: bytes, or an HTTP 429 with the Retry-After header."""

    def __init__(self, monkeypatch, *answers):
        self.answers, self.urls, self.sleeps = list(answers), [], []
        monkeypatch.setattr(species_gate.urllib.request, "urlopen", self.urlopen)
        monkeypatch.setattr(species_gate.time, "sleep", self.sleeps.append)
        monkeypatch.setattr(species_gate, "PAUSE", 0)

    def urlopen(self, request, timeout):
        self.urls.append(request.full_url)
        answer = self.answers.pop(0)
        if isinstance(answer, bytes):
            return io.BytesIO(answer)
        headers = email.message.Message()
        headers["Retry-After"] = answer
        raise urllib.error.HTTPError(request.full_url, 429, "Too Many Requests", headers, None)


def fit_catalog(tmp_path, data):
    sha = hashlib.sha256(data).hexdigest()
    catalog = read_catalog(write_catalog(tmp_path / "c.csv", [row("f.jpg", sha=sha)]))
    return catalog, photo_paths(catalog, tmp_path / "gate", tmp_path / "data")


def test_a_fit_photo_downloads_with_a_hash_check_and_a_test_photo_never(tmp_path, monkeypatch):
    data = b"photo bytes"
    catalog, paths = fit_catalog(tmp_path, data)
    web = FakeWeb(monkeypatch, data)
    ensure_photos(catalog, paths)
    ensure_photos(catalog, paths)
    assert web.urls == [URL] and paths["f.jpg"].read_bytes() == data
    assert paths["f.jpg"] == tmp_path / "data/f.jpg"
    paths["f.jpg"].write_bytes(b"changed")
    with pytest.raises(ValueError, match="SHA-256 of the gate photo f.jpg"):
        ensure_photos(catalog, paths)
    test = read_catalog(write_catalog(tmp_path / "t.csv", [row("t.jpg", part="test")]))
    with pytest.raises(ValueError, match="gate photo t.jpg is missing"):
        ensure_photos(test, photo_paths(test, tmp_path / "gate", tmp_path / "data"))
    assert web.urls == [URL]


def test_a_download_with_wrong_bytes_is_not_kept_and_the_next_run_downloads_again(
    tmp_path, monkeypatch
):
    data = b"photo bytes"
    catalog, paths = fit_catalog(tmp_path, data)
    web = FakeWeb(monkeypatch, b"wrong bytes", data)
    with pytest.raises(ValueError, match="download of f.jpg does not agree"):
        ensure_photos(catalog, paths)
    assert list((tmp_path / "data").iterdir()) == []
    ensure_photos(catalog, paths)
    assert web.urls == [URL, URL] and paths["f.jpg"].read_bytes() == data


def test_http_429_waits_retry_after_in_seconds_or_as_an_http_date(tmp_path, monkeypatch):
    data = b"photo bytes"
    catalog, paths = fit_catalog(tmp_path, data)
    later = email.utils.format_datetime(datetime.now(UTC) + timedelta(seconds=40), usegmt=True)
    web = FakeWeb(monkeypatch, "7", later, "soon", "\u00b2", data)
    ensure_photos(catalog, paths)
    assert paths["f.jpg"].read_bytes() == data and len(web.urls) == 5
    seven, date, invalid, superscript, pause = web.sleeps
    assert (seven, invalid, superscript, pause) == (7.0, 90.0, 120.0, 0) and 30 < date <= 40
    assert retry_delay("Wed, 21 Oct 2015 07:28:00 GMT", 0) == 0.0
    assert retry_delay(None, 1) == 60.0


def test_the_split_keeps_a_quarter_of_each_label_for_validation_and_repeats():
    labels = pd.Series(["cat"] * 40 + ["dog"] * 40 + ["other"] * 80)
    split = gate_split(labels, 2024)
    counts = (split == "validation").groupby(labels).sum().to_dict()
    assert counts == {"cat": 10, "dog": 10, "other": 20}
    assert split.equals(gate_split(labels, 2024)) and not split.equals(gate_split(labels, 1))


def test_the_threshold_is_the_smallest_that_stops_each_validation_other_photo():
    p = np.array([0.95, 0.97, 0.75, 0.55, 0.2])
    pet = np.array([1, 1, 1, 0, 0])
    threshold, table = pick_threshold(p, pet)
    assert threshold == 0.6
    assert table["other photos that pass"].tolist() == [1, 0, 0, 0, 0, 0, 0]
    assert table["cat or dog photos that pass"].iloc[1] == pytest.approx(1.0)
    with pytest.raises(ValueError, match="No threshold"):
        pick_threshold(np.array([0.9, 0.995]), np.array([1, 0]))


def fitted_gate(tmp_path, threshold=0.8):
    rng = np.random.default_rng(3)
    y = rng.integers(0, 2, 200)
    x = rng.normal(size=(200, 6)) + y[:, None]
    model = make_pipeline(StandardScaler(), LogisticRegression(alpha=1.0, max_iter=5000)).fit(x, y)
    gate = json.loads(save_gate(model, threshold, tmp_path).read_text(encoding="utf-8"))
    return model, gate, x


def test_the_gate_file_gives_the_probabilities_of_the_fit_and_its_threshold(tmp_path):
    model, gate, x = fitted_gate(tmp_path)
    assert (tmp_path / GATE_FILE).is_file() and gate["threshold"] == 0.8
    assert gate["version"] == species_gate.GATE_VERSION
    assert (gate["pretrained"], gate["revision"]) == (PRETRAINED["name"], PRETRAINED["revision"])
    p = model.predict_proba(x)[:, 1]
    assert np.allclose(cat_probability(gate, x), p, atol=1e-12)
    assert np.array_equal(cat_or_dog(gate, x), p >= 0.8)
    assert 0 < cat_or_dog(gate, x).sum() < len(x)


def test_a_suggestion_needs_the_gate_and_a_species_confidence_of_090():
    # The first number is the gate value, the second the cat value of the species model.
    gate = {"mean": [0, 0], "scale": [1, 1], "coef": [1, 0], "intercept": 0, "threshold": 0.5}
    species = {"mean": [0, 0], "scale": [1, 1], "coef": [0, 1], "intercept": 0}
    x = np.array([[3, 4], [3, -4], [-3, 4], [3, 0.5]])  # p(cat) 0.98, 0.02, 0.98, 0.62
    assert suggested(gate, species, x).tolist() == [True, True, False, False]


def test_min_confidence_is_the_same_as_in_the_api():
    routes = (ROOT / "services/api/app/species/routes.py").read_text(encoding="utf-8")
    found = re.search(r"^MIN_CONFIDENCE = ([\d.]+)$", routes, re.MULTILINE)
    assert float(found[1]) == MIN_CONFIDENCE


def test_the_committed_catalog_has_at_least_20_held_out_other_photos_and_a_cat_and_a_dog():
    catalog = committed()
    test = catalog[catalog["set"] == "test"]
    assert (test["label"] == "other").sum() >= 20
    assert sorted(test.loc[test["label"] != "other", "label"]) == ["cat", "dog"]
    assert {COROLLA, SOFA} <= set(test.loc[test["label"] == "other", "title"])
    assert (catalog["set"] == "fit").sum() > 3 * len(test)


def test_each_held_out_photo_is_in_git_with_its_hash_and_never_in_the_fit_set():
    catalog = committed()
    test, fit = catalog[catalog["set"] == "test"], catalog[catalog["set"] == "fit"]
    for name in test.index:
        assert sha256(GATE_DIR / "test" / name) == test.at[name, "sha256"], name
    listed = subprocess.run(
        ["git", "ls-files", "ml/species-gate/test"], cwd=ROOT, capture_output=True, text=True
    ).stdout.split()
    assert sorted(Path(f).name for f in listed) == sorted(test.index)
    assert sorted(p.name for p in (GATE_DIR / "test").iterdir()) == sorted(test.index)
    assert set(test["title"]).isdisjoint(fit["title"])
    assert set(test["sha256"]).isdisjoint(fit["sha256"])
    assert catalog["sha256"].is_unique and catalog["title"].is_unique


def test_the_manifest_names_the_committed_gate_file():
    manifest = json.loads((MODELS / MANIFEST_FILE).read_text(encoding="utf-8"))["gate"]
    gate_path = MODELS / manifest["file"]
    gate = json.loads(gate_path.read_text(encoding="utf-8"))
    assert manifest["file"] == GATE_FILE and manifest["version"] == gate["version"]
    assert manifest["sha256"] == sha256(gate_path)
    assert manifest["threshold"] == gate["threshold"] and 0.5 <= gate["threshold"] < 1
    assert manifest["held_out_other"]["n"] >= 20 and manifest["held_out_other"]["suggested"] <= 1
    tracked = subprocess.run(["git", "ls-files", "--error-unmatch", str(gate_path)], cwd=ROOT)
    assert tracked.returncode == 0


needs_onnx = pytest.mark.skipif(
    not ONNX.is_file() or sha256(ONNX) != PRETRAINED["sha256"], reason="no pinned ONNX file"
)


@pytest.fixture(scope="module")
def held_out():
    catalog = committed()
    test = catalog[catalog["set"] == "test"]
    x = embed([GATE_DIR / "test" / name for name in test.index], ONNX)
    gate = json.loads((MODELS / GATE_FILE).read_text(encoding="utf-8"))
    return test, x, gate


@needs_onnx
def test_the_committed_gate_stops_the_car_and_the_sofa_and_passes_the_cat_and_the_dog(held_out):
    test, x, gate = held_out
    passes = pd.Series(cat_or_dog(gate, x), index=test["title"])
    assert not passes[COROLLA] and not passes[SOFA]
    assert passes[(test["label"] != "other").to_numpy()].all()
    assert passes[(test["label"] == "other").to_numpy()].sum() <= 1


@needs_onnx
@pytest.mark.skipif(not (MODELS / MODEL_FILE).is_file(), reason="no species model file")
def test_at_most_one_held_out_other_photo_gets_a_suggestion_and_the_cat_and_dog_do(held_out):
    test, x, gate = held_out
    weights = json.loads((MODELS / MODEL_FILE).read_text(encoding="utf-8"))
    manifest = json.loads((MODELS / MANIFEST_FILE).read_text(encoding="utf-8"))
    assert sha256(MODELS / MODEL_FILE) == manifest["sha256"]
    got = pd.Series(suggested(gate, weights, x), index=test["label"])
    assert got["other"].sum() <= 1
    assert got["cat"].all() and got["dog"].all()
    p = cat_probability(weights, x[(test["label"] != "other").to_numpy()])
    assert (np.where(p >= 0.5, "cat", "dog") == test.loc[test["label"] != "other", "label"]).all()
