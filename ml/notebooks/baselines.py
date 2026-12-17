"""The split, the duplicate group check, the baselines and the metrics of notebook 02.

A later photo model uses the same functions, so that it gets the same split and
the same metrics as the baselines.
"""

import numpy as np
import pandas as pd
from sklearn.linear_model import RidgeCV
from sklearn.pipeline import Pipeline, make_pipeline
from sklearn.preprocessing import StandardScaler

SEED = 2024
NEAR_DUPLICATE_DISTANCE = 6  # The dHash threshold of notebook 01, section 9.
SETS = ("train", "validation", "test")
CUTS = (0.70, 0.85)  # train 70 %, validation 15 %, held-out test 15 % of the photos.
RIDGE_ALPHAS = np.logspace(-3, 3, 13)


def group_split(groups: pd.Series, seed: int = SEED) -> pd.Series:
    """Give each Id the set train, validation or test, with all Ids of a group in one set.

    groups is the group_id of each Id. The groups are shuffled with the seed. Then
    each group goes to the set where the photo count before it falls, so each set
    gets about its share of the photos. The same groups and seed give the same sets.
    """
    sizes = groups.value_counts().sort_index()
    order = sizes.index.to_numpy()[np.random.default_rng(seed).permutation(len(sizes))]
    sizes = sizes[order]
    before = (sizes.cumsum() - sizes) / sizes.sum()
    group_set = pd.Series(np.array(SETS)[np.searchsorted(CUTS, before, side="right")], order)
    return groups.map(group_set).rename("split")


def check_one_split_per_group(groups: pd.Series, split: pd.Series) -> None:
    """Raise ValueError when the Ids of one group are in more than one set."""
    sets_per_group = split.groupby(groups).nunique()
    leaked = sets_per_group[sets_per_group > 1].index.tolist()
    if leaked:
        raise ValueError(f"These groups are in more than one set: {leaked}")


def metadata_model() -> Pipeline:
    """A scaler and a ridge regression. Fit it on the training rows only.

    RidgeCV selects the alpha with leave-one-out on the rows that it is fit on.
    """
    return make_pipeline(StandardScaler(), RidgeCV(alphas=RIDGE_ALPHAS))


def scores(y_true: pd.Series, y_pred: pd.Series) -> dict[str, float]:
    """Return the RMSE and the MAE of the predictions."""
    error = np.asarray(y_pred, dtype=float) - np.asarray(y_true, dtype=float)
    return {"rmse": float(np.sqrt(np.mean(error**2))), "mae": float(np.mean(np.abs(error)))}


def metrics_table(
    y: pd.Series, split: pd.Series, predictions: dict[str, pd.Series]
) -> pd.DataFrame:
    """Return one row for each model and set, with the sample size n, the RMSE and the MAE."""
    rows = []
    for model, y_pred in predictions.items():
        for name in SETS:
            ids = split.index[split == name]
            rows.append({"model": model, "set": name, "n": len(ids)} | scores(y[ids], y_pred[ids]))
    return pd.DataFrame(rows)
