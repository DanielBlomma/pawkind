"""Run 03-model.ipynb on generated data and prove criteria 1 to 4 of B-29.

Each case runs notebook 02 first, so its split.csv is the reference held-out set.
Case "better": the score follows the photo embedding. Case "not": the score follows
3 flags and the embeddings are noise. Copies of case "better" change only the test
scores or only the validation scores. No token is set, so no run can download.
"""

import hashlib
import json
import re

import numpy as np
import pandas as pd
import pytest
from notebook02_data import FLAGS, ROOT, cell_text, copy_project, errors, execute
from photo_notebook_data import (
    MODELS,
    PHOTO,
    execute03,
    make_case,
    predict_file,
    results,
    ridge_fit,
    subgroups,
)
from PIL import Image
from test_baselines_notebook import numpy_predictions

from photo_model import ModelFileError, load_model, predict_from_file

WEIGHTS = "ml/models/photo-ridge-1.0.0.weights.json"


def case(factory, name, better, change=None, split=None):
    repo = factory.mktemp(name)
    notebooks = copy_project(repo)
    make_case(repo / "ml/data", better)
    if change:
        csv = repo / "ml/data/petfinder-pawpularity-score/train.csv"
        frame = pd.read_csv(csv)
        rows = frame["Id"].map(split) == change
        frame.loc[rows, "Pawpularity"] = np.random.default_rng(5).integers(1, 101, rows.sum())
        frame.to_csv(csv, index=False)
        return {"repo": repo, "nb03": execute03(notebooks)}
    nb02 = execute(notebooks)
    split = pd.read_csv(repo / "ml/data/split.csv", index_col="Id")["split"]
    train = pd.read_csv(repo / "ml/data/petfinder-pawpularity-score/train.csv", index_col="Id")
    x = pd.read_csv(repo / "ml/data/embeddings.csv", index_col="Id").loc[train.index]
    return {"repo": repo, "nb02": nb02, "nb03": execute03(notebooks), "split": split,
            "train": train, "x": x.to_numpy(float)}  # fmt: skip


@pytest.fixture(scope="module")
def runs(tmp_path_factory):
    with pytest.MonkeyPatch.context() as patch:
        patch.delenv("KAGGLE_API_TOKEN", raising=False)
        out = {"better": case(tmp_path_factory, "better", True)}
        out["not"] = case(tmp_path_factory, "not", False)
        split = out["better"]["split"]
        for name in ("test", "validation"):
            out[name] = case(tmp_path_factory, name, True, name, split)
    return out


def predictions(run) -> dict[str, np.ndarray]:
    """My own predictions of the 3 models for each row of train.csv."""
    train, split = run["train"], run["split"].reindex(run["train"].index)
    alpha = float(re.search(r"Selected alpha: (\S+)", cell_text(run["nb02"], "ridge.alpha_"))[1])
    mine = numpy_predictions(train.reset_index(), (split == "train").to_numpy(), alpha)
    return mine | {PHOTO: predict_file(run["repo"] / WEIGHTS, run["x"])}


def scores(y, p):
    return np.sqrt(np.mean((p - y) ** 2)), np.mean(np.abs(p - y))


def interval(y, p):
    """My percentile bootstrap: 2000 samples of the rows, seed 2024, 2.5 % and 97.5 %."""
    error = p - y
    rows = np.random.default_rng(2024).integers(0, len(error), (2000, len(error)))
    rmse, mae = np.sqrt((error[rows] ** 2).mean(1)), np.abs(error[rows]).mean(1)
    return [*np.percentile(rmse, [2.5, 97.5]), *np.percentile(mae, [2.5, 97.5])]


@pytest.mark.parametrize("name", ["better", "not"])
def test_k1_rmse_and_mae_of_3_models_on_the_test_rows_of_notebook_02(runs, name):
    run = runs[name]
    assert errors(run["nb02"]) == [] and errors(run["nb03"]) == []
    text = cell_text(run["nb03"], "table = results_table")
    assert "Bootstrap samples: 2000, seed: 2024" in text
    table = results(text)
    assert table.index.tolist() == MODELS
    test = (run["split"].reindex(run["train"].index) == "test").to_numpy()
    assert (table["n"] == test.sum()).all()
    y = run["train"]["Pawpularity"].to_numpy(float)
    for model, p in predictions(run).items():
        row = table.loc[model]
        assert [row.rmse, row.mae] == pytest.approx(scores(y[test], p[test]), abs=0.0015)
        limits = [row.rmse_low, row.rmse_high, row.mae_low, row.mae_high]
        assert limits == pytest.approx(interval(y[test], p[test]), abs=0.0015), model
        assert row.rmse_low < row.rmse < row.rmse_high and row.mae_low < row.mae < row.mae_high


def test_k1_alpha_comes_from_validation_and_the_model_from_train_only(runs):
    run = runs["better"]
    split = run["split"].reindex(run["train"].index).to_numpy()
    y, x = run["train"]["Pawpularity"].to_numpy(float), run["x"]
    tr, va = split == "train", split == "validation"
    val_rmse = []
    for alpha in np.logspace(-2, 5, 15):
        mean, std, coef, b = ridge_fit(x[tr], y[tr], alpha)
        val_rmse.append(scores(y[va], (x[va] - mean) / std @ coef + b)[0])
    alpha = np.logspace(-2, 5, 15)[int(np.argmin(val_rmse))]
    text = cell_text(run["nb03"], "pick_alpha(")
    assert f"Selected alpha (lowest validation RMSE): {alpha:g}" in text
    weights = load_model(run["repo"] / WEIGHTS)
    mean, std, coef, b = ridge_fit(x[tr], y[tr], alpha)
    assert weights["coef"] == pytest.approx(coef.tolist(), rel=1e-6, abs=1e-9)
    assert weights["mean"] == pytest.approx(mean.tolist())
    assert weights["intercept"] == pytest.approx(b)


def test_k1_the_test_scores_do_not_change_alpha_or_the_model_file(runs):
    sha = hashlib.sha256((runs["better"]["repo"] / WEIGHTS).read_bytes()).hexdigest()
    alphas = cell_text(runs["better"]["nb03"], "pick_alpha(")
    assert errors(runs["test"]["nb03"]) == [] and errors(runs["validation"]["nb03"]) == []
    assert cell_text(runs["test"]["nb03"], "pick_alpha(") == alphas
    assert hashlib.sha256((runs["test"]["repo"] / WEIGHTS).read_bytes()).hexdigest() == sha
    assert cell_text(runs["validation"]["nb03"], "pick_alpha(") != alphas
    assert cell_text(runs["test"]["nb03"], "table = results_table") != cell_text(
        runs["better"]["nb03"], "table = results_table"
    )


@pytest.mark.parametrize("name", ["better", "not"])
def test_k2_representative_errors_are_shown(runs, name):
    run = runs[name]
    cell = next(c for c in run["nb03"].cells if "extremes(error)" in c.source)
    assert [o for o in cell.outputs if "image/png" in o.get("data", {})]
    text = cell_text(run["nb03"], "extremes(error)")
    test = (run["split"].reindex(run["train"].index) == "test").to_numpy()
    error = (predictions(run)[PHOTO] - run["train"]["Pawpularity"].to_numpy(float))[test]
    assert f"mean {error.mean():.2f}, median {np.median(error):.2f}" in text
    counts = re.findall(r"^\((\d+), (\d+)\]\s+(\d+)", text, re.MULTILINE)
    assert len(counts) == 5 and sum(int(c[2]) for c in counts) == test.sum()
    order = np.argsort(np.abs(error))
    expected = [*order[::-1][:6], *order[:6]]
    figure = np.load(run["repo"] / "ml/data/figure.npz")
    assert figure["labels"][0] == "Largest errors" and figure["labels"][6] == "Smallest errors"
    ids, y = run["train"].index[test], run["train"]["Pawpularity"][test]
    predicted = predictions(run)[PHOTO][test]
    folder = run["repo"] / "ml/data/petfinder-pawpularity-score/train"
    for k, i in enumerate(expected):
        assert figure["titles"][k] == f"true {y.iloc[i]}, predicted {predicted[i]:.0f}", k
        with Image.open(folder / f"{ids[i]}.jpg") as photo:
            pixels = np.asarray(photo.convert("RGB").resize((160, 160)))
        assert np.array_equal(figure["images"][k], pixels), k


@pytest.mark.parametrize("name", ["better", "not"])
def test_k2_subgroup_errors_for_the_12_flags_agree_with_my_numbers(runs, name):
    run = runs[name]
    best = json.loads((run["repo"] / "ml/models/manifest.json").read_text())["verdict"]
    mine = predictions(run)
    test = (run["split"].reindex(run["train"].index) == "test").to_numpy()
    flags, y = run["train"][FLAGS].to_numpy()[test], run["train"]["Pawpularity"].to_numpy(float)
    photo, base = mine[PHOTO][test], mine[best["best_baseline"]][test]
    table = subgroups(cell_text(run["nb03"], "subgroup_table("))
    assert table["flag"].tolist() == [f for f in FLAGS for _ in (0, 1)]
    for row in table.itertuples():
        rows = flags[:, FLAGS.index(row.flag)] == row.value
        assert row.n == rows.sum(), row
        if not rows.any():
            assert np.isnan([row.m1, row.m2, row.m3, row.m4]).all(), row
            continue
        expected = [*scores(y[test][rows], photo[rows]), *scores(y[test][rows], base[rows])]
        assert [row.m1, row.m2, row.m3, row.m4] == pytest.approx(expected, abs=0.0015), row


def test_k2_an_empty_subgroup_does_not_stop_the_notebook(runs):
    table = subgroups(cell_text(runs["not"]["nb03"], "subgroup_table("))
    action = table[(table.flag == "Action") & (table.value == 1)]
    assert action["n"].tolist() == [0]
    assert errors(runs["not"]["nb03"]) == []
    assert "Model version: 1.0.0" in cell_text(runs["not"]["nb03"], "save_model(")


@pytest.mark.parametrize(("name", "better"), [("better", True), ("not", False)])
def test_k3_the_verdict_follows_the_numbers(runs, name, better):
    run = runs[name]
    table = results(cell_text(run["nb03"], "table = results_table"))
    baselines = table.drop(index=PHOTO)
    best = baselines["rmse"].idxmin()
    assert bool(table.loc[PHOTO, "rmse"] < baselines["rmse"].min()) is better
    cell = next(c for c in run["nb03"].cells if "result = verdict(" in c.source)
    shown = "".join(o["data"]["text/markdown"] for o in cell.outputs)
    verdict = json.loads((run["repo"] / "ml/models/manifest.json").read_text())["verdict"]
    assert verdict["better"] is better and verdict["best_baseline"] == best
    assert shown == f"**Verdict:** {verdict['text']}"
    if better:
        assert shown.startswith("**Verdict:** The photo model is better than the best baseline")
    else:
        assert shown.startswith("**Verdict:** The photo model is NOT better than the best")
        assert "Use the best baseline, not the photo model." in shown
        assert best == "metadata only (ridge)"


@pytest.mark.parametrize("name", ["better", "not"])
def test_k4_the_manifest_and_the_output_record_the_version_and_the_hash(runs, name):
    run = runs[name]
    path = run["repo"] / WEIGHTS
    sha = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest = json.loads((run["repo"] / "ml/models/manifest.json").read_text())
    assert manifest["version"] == "1.0.0" and manifest["file"] == path.name
    assert manifest["sha256"] == sha
    text = cell_text(run["nb03"], "save_model(")
    assert "Model version: 1.0.0" in text and f"Model file: {path.name}" in text
    assert f"SHA-256 of the model file: {sha}" in text
    table = results(cell_text(run["nb03"], "table = results_table"))
    for model in MODELS:
        recorded = manifest["test_metrics"][model]
        assert recorded == pytest.approx(table.loc[model].to_dict(), abs=0.0005), model
    changed = run["repo"] / "changed.weights.json"
    changed.write_text(path.read_text().replace("1.0.0", "1.0.1"))
    assert hashlib.sha256(changed.read_bytes()).hexdigest() != manifest["sha256"]


def test_k4_a_missing_model_file_gives_an_error_with_the_file_name(tmp_path):
    (tmp_path / "manifest.json").write_bytes((ROOT / "ml/models/manifest.json").read_bytes())
    missing = re.escape("photo-ridge-1.0.0.weights.json is missing")
    with pytest.raises(ModelFileError, match=missing):
        predict_from_file(tmp_path / "photo-ridge-1.0.0.weights.json", np.zeros((1, 8)))


def test_the_outputs_have_no_ids_of_the_data(runs):
    for run in (runs["better"], runs["not"]):
        shown = "".join(str(o) for c in run["nb03"].cells for o in c.get("outputs", []))
        assert [i for i in run["train"].index if i in shown] == []
