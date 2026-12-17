"""Tests of baselines.py with small synthetic data only."""

import numpy as np
import pandas as pd
import pytest

from baselines import (
    check_one_split_per_group,
    group_split,
    metadata_model,
    metrics_table,
    scores,
)


def synthetic_groups(n: int = 1000) -> pd.Series:
    """n Ids in groups of 1 to 4 photos."""
    sizes = np.random.default_rng(1).integers(1, 5, n)
    group = np.repeat(np.arange(n), sizes)[:n]
    ids = pd.Index([f"id{i:04d}" for i in range(n)], name="Id")
    return pd.Series(group, index=ids, name="group_id")


def test_the_same_seed_gives_the_same_split():
    groups = synthetic_groups()
    pd.testing.assert_series_equal(group_split(groups, 7), group_split(groups, 7))


def test_another_seed_gives_another_split():
    groups = synthetic_groups()
    assert not group_split(groups, 7).equals(group_split(groups, 8))


def test_each_group_is_in_one_set_and_each_id_has_a_set():
    groups = synthetic_groups()
    split = group_split(groups)
    assert split.notna().all()
    assert (split.groupby(groups).nunique() == 1).all()
    check_one_split_per_group(groups, split)


def test_the_sets_are_near_70_15_15_percent():
    share = group_split(synthetic_groups()).value_counts(normalize=True)
    assert share["train"] == pytest.approx(0.70, abs=0.01)
    assert share["validation"] == pytest.approx(0.15, abs=0.01)
    assert share["test"] == pytest.approx(0.15, abs=0.01)


def test_the_check_names_a_group_in_two_sets():
    groups = pd.Series([0, 0, 1, 2], index=["a", "b", "c", "d"])
    split = pd.Series(["train", "test", "train", "validation"], index=groups.index)
    with pytest.raises(ValueError, match=r"\[0\]"):
        check_one_split_per_group(groups, split)


def test_scores():
    result = scores(pd.Series([10, 20, 30, 40]), pd.Series([12, 18, 30, 44]))
    assert result["rmse"] == pytest.approx(np.sqrt((4 + 4 + 0 + 16) / 4))
    assert result["mae"] == pytest.approx((2 + 2 + 0 + 4) / 4)


def test_the_metadata_model_scales_with_the_training_rows_only():
    rng = np.random.default_rng(3)
    x_train = pd.DataFrame(rng.integers(0, 2, (50, 3)), columns=["a", "b", "c"])
    y_train = x_train["a"] * 10 + rng.normal(0, 1, 50)
    model = metadata_model().fit(x_train, y_train)
    scaler = model.named_steps["standardscaler"]
    np.testing.assert_allclose(scaler.mean_, x_train.mean().to_numpy())


def test_metrics_table_has_a_row_for_each_model_and_set():
    ids = pd.Index(["a", "b", "c", "d"])
    y = pd.Series([10.0, 20.0, 30.0, 40.0], index=ids)
    split = pd.Series(["train", "train", "validation", "test"], index=ids)
    table = metrics_table(y, split, {"mean": pd.Series(15.0, index=ids), "exact": y})
    assert table[["model", "set", "n"]].values.tolist() == [
        ["mean", "train", 2],
        ["mean", "validation", 1],
        ["mean", "test", 1],
        ["exact", "train", 2],
        ["exact", "validation", 1],
        ["exact", "test", 1],
    ]
    assert table["rmse"].tolist() == [5.0, 15.0, 25.0, 0.0, 0.0, 0.0]


def test_a_group_larger_than_one_set_stays_whole_in_one_set():
    groups = pd.Series([0] * 40 + list(range(1, 61)), index=[f"id{i:03d}" for i in range(100)])
    split = group_split(groups)
    assert split.notna().all()
    assert split[groups == 0].nunique() == 1
    check_one_split_per_group(groups, split)


def test_a_group_with_one_photo_gets_one_set():
    split = group_split(pd.Series([5], index=["only"]))
    assert split.tolist() == ["train"]
    check_one_split_per_group(pd.Series([5], index=["only"]), split)


def test_data_without_near_duplicates_gives_70_15_15_photos():
    groups = pd.Series(range(1000), index=[f"id{i:04d}" for i in range(1000)])
    split = group_split(groups)
    assert split.value_counts().to_dict() == {"train": 700, "validation": 150, "test": 150}
    check_one_split_per_group(groups, split)
