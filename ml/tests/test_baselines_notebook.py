"""Run 02-baselines.ipynb on a generated data set and prove criteria 1 to 4 of B-24.

Run 1 and run 2 use the same folder. Run 3 is a copy where only the scores of the
validation and test rows are changed to random scores. No token is set, so no run can download.
"""

import hashlib
import re
import shutil
import tomllib
from importlib.metadata import version

import numpy as np
import pandas as pd
import pytest
from notebook02_data import (
    FLAGS,
    ROOT,
    cell_text,
    copy_project,
    errors,
    execute,
    make_data,
    table,
)

from baselines import group_split

SETS = ["train", "validation", "test"]
MODELS = ["mean score", "metadata only (ridge)"]


@pytest.fixture(scope="module")
def runs(tmp_path_factory):
    repo = tmp_path_factory.mktemp("repo")
    notebooks = copy_project(repo)
    train, known = make_data(repo / "ml/data")
    with pytest.MonkeyPatch.context() as patch:
        patch.delenv("KAGGLE_API_TOKEN", raising=False)
        first = execute(notebooks)
        split1 = pd.read_csv(repo / "ml/data/split.csv")
        second = execute(notebooks)
        split2 = pd.read_csv(repo / "ml/data/split.csv")

        held = tmp_path_factory.mktemp("held")
        shutil.copytree(repo / "ml", held / "ml")
        shutil.copytree(repo / "docs", held / "docs")
        csv = held / "ml/data/petfinder-pawpularity-score/train.csv"
        changed = pd.read_csv(csv)
        out = changed["Id"].map(split1.set_index("Id")["split"]) != "train"
        # Scores with no signal: a selection of alpha on these rows gives another alpha.
        noise = np.random.default_rng(7).integers(1, 101, out.sum())
        changed.loc[out, "Pawpularity"] = noise
        changed.to_csv(csv, index=False)
        third = execute(held / "ml/notebooks")
    return {
        "nb": [first, second, third],
        "split": [split1, split2],
        "train": train,
        "known": known,
        "repo": repo,
    }


def test_k1_two_runs_give_the_same_sets_and_the_same_table(runs):
    first, second, _ = runs["nb"]
    assert errors(first) == [] and errors(second) == []
    split1, split2 = runs["split"]
    assert list(split1.columns) == ["Id", "group_id", "split"]
    pd.testing.assert_frame_equal(split1, split2)
    for name in SETS:
        assert set(split1.Id[split1.split == name]) == set(split2.Id[split2.split == name])
    assert cell_text(first, "table = metrics_table") == cell_text(second, "table = metrics_table")


def test_k1_another_seed_gives_other_sets(runs):
    split = runs["split"][0].set_index("Id")
    assert group_split(split["group_id"], 2024).equals(split["split"].rename("split"))
    assert not group_split(split["group_id"], 2025).equals(split["split"])


def test_k2_each_known_near_duplicate_set_is_one_group_in_one_set(runs):
    split = runs["split"][0].set_index("Id")
    for ids in runs["known"]:
        assert split.loc[ids, "group_id"].nunique() == 1, ids
        assert split.loc[ids, "split"].nunique() == 1, ids
    sizes = split["group_id"].value_counts()
    assert sorted(sizes[sizes > 1]) == sorted(len(ids) for ids in runs["known"])
    assert (split.groupby("group_id")["split"].nunique() == 1).all()
    assert "Check passed: each near-duplicate group is in one set only." in cell_text(
        runs["nb"][0], "check_one_split_per_group(groups, split)"
    )


def numpy_predictions(train: pd.DataFrame, is_train: pd.Series, alpha: float) -> dict:
    """The two baselines in plain numpy, with the scaler and the mean of the training rows."""
    x = train[FLAGS].to_numpy(float)
    y = train["Pawpularity"].to_numpy(float)
    mean, std = x[is_train].mean(0), x[is_train].std(0)
    z = (x - mean) / np.where(std == 0, 1, std)
    zc = z[is_train] - z[is_train].mean(0)
    yc = y[is_train] - y[is_train].mean()
    beta = np.linalg.solve(zc.T @ zc + alpha * np.eye(len(FLAGS)), zc.T @ yc)
    ridge = (z - z[is_train].mean(0)) @ beta + y[is_train].mean()
    return {"mean score": np.full(len(y), y[is_train].mean()), "metadata only (ridge)": ridge}


def test_k3_the_table_has_rmse_mae_and_n_for_each_set_and_my_numbers_agree(runs):
    train = runs["train"].set_index("Id")
    split = runs["split"][0].set_index("Id")["split"]
    assert sorted(split.index) == sorted(train.index) and split.index.is_unique
    shown = table(runs["nb"][0])
    assert shown[["model", "set"]].values.tolist() == [[m, s] for m in MODELS for s in SETS]
    for model in MODELS:
        rows = shown[shown.model == model].set_index("set")
        assert (rows["n"] > 0).all()
        assert rows["n"].to_dict() == split.value_counts().to_dict()
        assert rows["n"].sum() == len(train)

    split = split.reindex(train.index)
    printed = cell_text(runs["nb"][0], "ridge.alpha_")
    alpha = float(re.search(r"Selected alpha: (\S+)", printed)[1])
    mine = numpy_predictions(train.reset_index(), (split == "train").to_numpy(), alpha)
    y = train["Pawpularity"].to_numpy(float)
    for row in shown.itertuples():
        error = (mine[row.model] - y)[(split == row.set).to_numpy()]
        assert row.rmse == pytest.approx(np.sqrt(np.mean(error**2)), abs=0.0015), row
        assert row.mae == pytest.approx(np.mean(np.abs(error)), abs=0.0015), row


def test_k3_the_held_out_scores_do_not_change_the_model(runs):
    first, _, third = runs["nb"]
    assert errors(third) == []
    assert cell_text(first, "ridge.alpha_") == cell_text(third, "ridge.alpha_")
    before, after = table(first), table(third)
    pd.testing.assert_frame_equal(before[before.set == "train"], after[after.set == "train"])
    assert not before.equals(after)


def test_k4_the_source_the_license_and_the_versions_are_recorded(runs):
    record = cell_text(runs["nb"][0], 'print(f"Source:')
    source = "https://www.kaggle.com/competitions/petfinder-ai-fur-good/data"
    assert f"Source: {source}, folder petfinder-pawpularity-score" in record
    csv = runs["repo"] / "ml/data/petfinder-pawpularity-score/train.csv"
    assert f"SHA-256 of train.csv: {hashlib.sha256(csv.read_bytes()).hexdigest()}" in record
    assert "## 9. License and allowed use of the Pawpularity data" in record
    assert "Subject to Competition Rules" in record
    assert "Non-commercial use only" in record

    shown = dict(re.findall(r"^\s*([a-z0-9._-]+)\s+(\d[0-9a-z.+]*)$", record, re.MULTILINE))
    assert shown.pop("python").startswith("3.12.")
    lock = tomllib.loads((ROOT / "ml/uv.lock").read_text(encoding="utf-8"))
    locked = {package["name"]: package["version"] for package in lock["package"]}
    project = tomllib.loads((ROOT / "ml/pyproject.toml").read_text(encoding="utf-8"))["project"]
    names = [re.match(r"[a-z0-9._-]+", spec)[0] for spec in project["dependencies"]]
    assert "scikit-learn" in names
    assert shown == {name: locked[name] for name in names}
    assert shown == {name: version(name) for name in names}


def test_the_outputs_have_no_ids_of_the_data(runs):
    shown = "".join(str(o) for c in runs["nb"][0].cells for o in c.get("outputs", []))
    assert [i for i in runs["train"]["Id"] if i in shown] == []


def test_a_missing_data_folder_gives_a_clear_error(tmp_path, monkeypatch):
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)
    notebook = execute(copy_project(tmp_path))
    error = errors(notebook)[0]
    assert error.ename == "KaggleDataError"
    assert "The environment variable KAGGLE_API_TOKEN is not set" in error.evalue
