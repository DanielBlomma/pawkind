"""Run 06-species.ipynb on generated data and prove the criteria of B-141 (tester, T2).

Case "main": the class moves one embedding number, so the model makes some errors. Copies of
"main" change the label (Type) of only the validation rows or only the test rows. Case "good"
is easy. Case "main" is below the goal. No token is set, so no run can download.
"""

import hashlib
import json
import shutil
import subprocess

import numpy as np
import pandas as pd
import pytest
from notebook02_data import ROOT, cell_text, copy_project, errors
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from species_notebook_data import FOLDER, execute06, make_case, printed_alpha, printed_test
from test_repo_hygiene import gate_test_photos

EMB = [f"e{i}" for i in range(8)]
ALPHAS = np.logspace(-2, 4, 13)
WEIGHTS = "ml/models/species-logreg-1.0.0.weights.json"
MANIFEST = "ml/models/species-manifest.json"


def run(factory, name, sep, flip=None, split=None):
    repo = factory.mktemp(name)
    notebooks = copy_project(repo)
    data = make_case(repo / "ml/data", sep)
    if flip:
        csv = repo / "ml/data" / FOLDER / "train/train.csv"
        raw = pd.read_csv(csv, index_col="PetID")
        rows = split.index[split["split"] == flip]
        raw.loc[rows, "Type"] = 3 - raw.loc[rows, "Type"]
        raw.to_csv(csv)
        data["Type"] = raw["Type"]
    notebook = execute06(notebooks)
    split = pd.read_csv(repo / "ml/data/split.csv", index_col="PetID")
    return {"repo": repo, "nb": notebook, "data": data, "split": split}


@pytest.fixture(scope="module")
def runs(tmp_path_factory):
    with pytest.MonkeyPatch.context() as patch:
        patch.delenv("KAGGLE_API_TOKEN", raising=False)
        out = {"main": run(tmp_path_factory, "main", 1.0)}
        for part in ("validation", "test"):
            out[part] = run(tmp_path_factory, part, 1.0, part, out["main"]["split"])
        out["good"] = run(tmp_path_factory, "good", 4.0)
    return out


def labels_and_inputs(r, part):
    rows = r["split"].index[r["split"]["split"] == part]
    return (r["data"].loc[rows, "Type"] == 2).astype(int).to_numpy(), r["data"].loc[rows, EMB]


def file_classes(repo, x):
    w = json.loads((repo / WEIGHTS).read_text(encoding="utf-8"))
    z = (x.to_numpy(float) - np.array(w["mean"])) / np.array(w["scale"])
    return (1 / (1 + np.exp(-(z @ np.array(w["coef"]) + w["intercept"]))) >= 0.5).astype(int)


def train_fit(r, alpha):
    y, x = labels_and_inputs(r, "train")
    model = make_pipeline(StandardScaler(), LogisticRegression(alpha=alpha, max_iter=5000))
    return model.fit(x, y)


def expected_alpha(r):
    """The alpha with the highest validation accuracy; a tie takes the largest alpha."""
    y_val, x_val = labels_and_inputs(r, "validation")
    scores = [np.mean((train_fit(r, a).predict_proba(x_val)[:, 1] >= 0.5) == y_val) for a in ALPHAS]
    return max(a for a, s in zip(ALPHAS, scores, strict=True) if s == max(scores))


def rescuer_interval(correct, groups):
    """Percentile 95 % interval of 2000 samples of whole rescuers, seed 2024."""
    codes, names = pd.factorize(pd.Series(groups))
    members = [np.flatnonzero(codes == k) for k in range(len(names))]
    picks = np.random.default_rng(2024).integers(0, len(members), (2000, len(members)))
    values = [correct[np.concatenate([members[k] for k in pick])].mean() for pick in picks]
    return np.percentile(values, [2.5, 97.5])


def manifest(repo):
    return json.loads((repo / MANIFEST).read_text(encoding="utf-8"))


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True)


def test_k1_the_notebook_prints_the_test_accuracy_with_an_interval_over_rescuers(runs):
    r = runs["main"]
    assert errors(r["nb"]) == []
    shown = printed_test(r["nb"])
    y, x = labels_and_inputs(r, "test")
    correct = file_classes(r["repo"], x) == y
    low, high = rescuer_interval(correct, r["split"].loc[x.index, "rescuer"])
    assert shown["n"] == len(y)
    assert shown["accuracy"] == pytest.approx(correct.mean(), abs=5e-5)
    assert (shown["low"], shown["high"]) == pytest.approx((low, high), abs=5e-5)
    assert 0 < shown["low"] < shown["accuracy"] < shown["high"] < 1


def test_k1_each_rescuer_is_in_one_set_and_each_photo_is_one_row(runs):
    r = runs["main"]
    split, data = r["split"], r["data"]
    assert split.groupby("rescuer")["split"].nunique().max() == 1
    assert (split["rescuer"] == data.loc[split.index, "RescuerID"]).all()
    assert set(split["split"]) == {"train", "validation", "test"}
    same_photo = sorted(data.index[:2])
    assert same_photo[0] in split.index and same_photo[1] not in split.index
    assert data.index[-1] not in split.index  # PhotoAmt 0
    assert len(split) == len(data) - 2
    assert manifest(r["repo"])["sizes"] == split["split"].value_counts().to_dict()


def test_k1_the_validation_rows_select_alpha(runs):
    for name in ("main", "validation"):
        alpha = expected_alpha(runs[name])
        w = json.loads((runs[name]["repo"] / WEIGHTS).read_text(encoding="utf-8"))
        assert printed_alpha(runs[name]["nb"])[0] == pytest.approx(alpha, rel=1e-5), name
        assert w["alpha"] == pytest.approx(alpha), name
    assert expected_alpha(runs["main"]) != expected_alpha(runs["validation"])


def test_k1_the_model_file_is_a_fit_on_the_train_rows_only(runs):
    r = runs["main"]
    w = json.loads((r["repo"] / WEIGHTS).read_text(encoding="utf-8"))
    reference = train_fit(r, expected_alpha(r))
    scaler, logreg = reference.named_steps.values()
    assert np.allclose(w["mean"], scaler.mean_) and np.allclose(w["scale"], scaler.scale_)
    assert np.allclose(w["coef"], logreg.coef_[0])
    assert np.isclose(w["intercept"], logreg.intercept_[0])


def test_k1_the_test_rows_change_no_fit_and_no_choice(runs):
    main, test = runs["main"], runs["test"]
    assert errors(test["nb"]) == []
    assert printed_alpha(test["nb"])[1] == printed_alpha(main["nb"])[1]
    assert (test["repo"] / WEIGHTS).read_bytes() == (main["repo"] / WEIGHTS).read_bytes()
    assert printed_test(test["nb"])["accuracy"] != printed_test(main["nb"])["accuracy"]


def test_k2_the_goal_is_met_only_at_95_percent_or_more(runs):
    good, weak = runs["good"], runs["main"]
    assert printed_test(good["nb"])["accuracy"] >= 0.95
    assert "The model meets the goal" in cell_text(good["nb"], "meets = metrics")
    assert manifest(good["repo"])["meets_goal"] is True
    assert 0.6 < printed_test(weak["nb"])["accuracy"] < 0.95
    assert "The model does NOT meet the goal" in cell_text(weak["nb"], "meets = metrics")
    assert manifest(weak["repo"])["meets_goal"] is False


def test_k2_the_committed_manifest_gives_a_test_accuracy_of_95_percent_or_more():
    committed = json.loads(git("show", f"HEAD:{MANIFEST}").stdout)
    assert committed["test_metrics"]["accuracy"] >= 0.95
    assert committed["meets_goal"] is True


def test_k3_the_manifest_gives_the_version_the_sha256_and_the_printed_metrics(runs):
    r = runs["main"]
    m = manifest(r["repo"])
    weights = r["repo"] / WEIGHTS
    version = json.loads(weights.read_text(encoding="utf-8"))["version"]
    assert m["version"] == version and m["file"] == f"species-logreg-{version}.weights.json"
    assert m["sha256"] == hashlib.sha256(weights.read_bytes()).hexdigest()
    shown = printed_test(r["nb"])
    metrics = m["test_metrics"]
    assert metrics["n"] == shown["n"]
    for key, name in (("accuracy", "accuracy"), ("accuracy_low", "low"), ("accuracy_high", "high")):
        assert metrics[key] == pytest.approx(shown[name], abs=1e-4), key


def test_k3_git_tracks_the_manifest_and_no_data_and_no_model_file():
    committed = json.loads(git("show", f"HEAD:{MANIFEST}").stdout)
    assert git("ls-files", "--error-unmatch", MANIFEST).returncode == 0
    assert git("check-ignore", "-q", f"ml/models/{committed['file']}").returncode == 0
    assert git("check-ignore", "-q", "ml/data/species-embeddings-abc-def.npz").returncode == 0
    tracked = git("ls-files", "ml").stdout.split()
    assert [f for f in tracked if f.startswith("ml/data/") or f.endswith(".weights.json")] == []
    gate = {"ml/species-gate/photos.csv"} | {str(p) for p in gate_test_photos()}  # B-173
    suffixes = (".jpg", ".csv", ".npz", ".onnx")
    assert [f for f in tracked if f.endswith(suffixes) and f not in gate] == []


def break_data(data_dir, kind, pet):
    """Make one fault in the data. Return the text that the error must have."""
    photo = data_dir / FOLDER / "train_images" / f"{pet}-1.jpg"
    if kind == "no data":
        shutil.rmtree(data_dir / FOLDER)
        return "KAGGLE_API_TOKEN"
    if kind == "missing photo":
        photo.unlink()
        return photo.name
    if kind == "not a photo":
        photo.write_bytes(b"this is not an image")
        return photo.name
    photo.write_bytes(photo.read_bytes()[: photo.stat().st_size * 6 // 10])
    return "truncated"


@pytest.mark.parametrize("kind", ["no data", "missing photo", "not a photo", "truncated photo"])
def test_edge_a_fault_in_the_data_stops_the_run_with_a_clear_message(tmp_path, monkeypatch, kind):
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)
    notebooks = copy_project(tmp_path)
    data = make_case(tmp_path / "ml/data", 1.0)
    expected = break_data(tmp_path / "ml/data", kind, data.index[5])
    notebook = execute06(notebooks)
    found = errors(notebook)
    assert found, "the run did not stop"
    assert expected in f"{found[0].ename}: {found[0].evalue}"
    assert not (tmp_path / WEIGHTS).exists() and not (tmp_path / MANIFEST).exists()
    assert "Test accuracy" not in cell_text(notebook, "metrics = held_out_metrics")
