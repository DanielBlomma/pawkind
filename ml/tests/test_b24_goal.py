"""The goal of B-24: a later photo model can show if it is better than the baselines.

The later model reads split.csv of a notebook run and scores itself with metrics_table.
It must get the same baseline numbers as the notebook table, on the same held-out rows.
"""

import numpy as np
import pandas as pd
from notebook02_data import copy_project, errors, execute, make_data, table

from baselines import metrics_table


def test_a_later_model_uses_the_split_and_gets_the_same_baseline_scores(tmp_path, monkeypatch):
    monkeypatch.delenv("KAGGLE_API_TOKEN", raising=False)
    notebooks = copy_project(tmp_path)
    train, _ = make_data(tmp_path / "ml/data")
    run = execute(notebooks)
    assert errors(run) == []

    split = pd.read_csv(tmp_path / "ml/data/split.csv").set_index("Id")["split"]
    y = train.set_index("Id")["Pawpularity"].reindex(split.index).astype(float)
    mean = pd.Series(y[split == "train"].mean(), index=split.index)
    noise = np.random.default_rng(1).normal(0, 2, len(y))
    later = y + noise  # A later model that is near the true scores.
    mine = metrics_table(y, split, {"mean score": mean, "later": later}).round(3)

    shown = table(run)
    baseline = shown[shown.model == "mean score"].reset_index(drop=True)
    pd.testing.assert_frame_equal(mine[mine.model == "mean score"].reset_index(drop=True), baseline)
    test = mine[mine.set == "test"].set_index("model")
    assert test.loc["later", "rmse"] < test.loc["mean score", "rmse"]
    assert test.loc["later", "n"] == test.loc["mean score", "n"] > 0
