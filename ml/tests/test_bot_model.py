"""The generator, the split, the rules, the threshold and the metrics of notebook 05."""

import math

import numpy as np
import pandas as pd
import pytest

from bot_data import TYPES, generate
from bot_model import bootstrap_rates, choose_threshold, rates, rule_flags, split
from bot_predict import FEATURES


@pytest.fixture(scope="module")
def log():
    return generate(1500, 7)


def test_the_generator_is_repeatable_and_makes_each_type(log):
    sessions, events = log
    again = generate(1500, 7)
    pd.testing.assert_frame_equal(sessions, again[0])
    pd.testing.assert_frame_equal(events, again[1])
    assert not generate(1500, 8)[1].equals(events)
    assert set(sessions["type"]) == set(TYPES)
    assert (sessions["is_bot"] == sessions["type"].map(lambda t: TYPES[t]["bot"])).all()


def test_the_events_have_no_personal_data_and_valid_amounts(log):
    sessions, events = log
    assert list(events.columns) == ["session", "time", "kind", "campaign", "amount"]
    assert list(sessions.columns) == ["session", "type", "is_bot", "user_agent"]
    assert set(events["kind"]) == {"click", "share", "donation"}
    donation = events["kind"] == "donation"
    assert events.loc[~donation, "amount"].isna().all()
    assert events.loc[donation, "amount"].between(5, 10000).all()  # The limits of #2418.
    assert (events.groupby("session")["time"].diff().dropna() >= 0).all()


def test_rates_on_known_flags():
    y, flags = [1, 1, 0, 0, 0], [1, 0, 1, 0, 0]
    assert rates(y, flags) == pytest.approx({"precision": 0.5, "recall": 0.5, "fpr": 1 / 3})
    assert math.isnan(rates(y, [0] * 5)["precision"])
    assert rates(y, [0] * 5)["recall"] == 0.0


def test_bootstrap_rates_are_repeatable_and_hold_the_point():
    rng = np.random.default_rng(1)
    y = rng.random(400) < 0.2
    flags = np.where(rng.random(400) < 0.85, y, ~y)
    result = bootstrap_rates(y, flags, samples=500)
    assert result == bootstrap_rates(y, flags, samples=500)
    assert (result["n"], result["bots"]) == (400, y.sum())
    for name in ["precision", "recall", "fpr"]:
        assert result[f"{name}_low"] < result[name] < result[f"{name}_high"]
    perfect = bootstrap_rates(y, y, samples=200)
    assert (perfect["recall_low"], perfect["recall_high"], perfect["fpr_high"]) == (1, 1, 0)


def test_the_threshold_is_the_lowest_with_the_allowed_fpr():
    rng = np.random.default_rng(2)
    y = np.r_[np.zeros(500, int), np.ones(80, int)]
    p = np.r_[rng.beta(2, 8, 500), rng.beta(5, 2, 80)]
    threshold = choose_threshold(y, p, 0.01)
    assert rates(y, p >= threshold)["fpr"] <= 0.01
    lower = p[p < threshold].max()
    assert rates(y, p >= lower)["fpr"] > 0.01
    assert choose_threshold(y, p, 0.0) > p[y == 0].max()


def test_split_is_disjoint_stratified_and_repeatable(log):
    labels = log[0].set_index("session")["is_bot"]
    part = split(labels)
    assert part.equals(split(labels))
    assert part.notna().all()
    assert part.value_counts().to_dict() == {"train": 900, "validation": 300, "test": 300}
    shares = labels.groupby(part).mean()
    assert shares.max() - shares.min() < 0.01


def row(**values):
    base = dict.fromkeys(FEATURES, 0.0) | {"events_per_minute": 2.0, "gap_cv": 0.8}
    return base | values


def test_each_rule_flags_alone_and_a_normal_session_is_not_flagged():
    x = pd.DataFrame([
        row(),
        row(events_per_minute=30.0),
        row(events_per_minute=30.5),
        row(gap_cv=0.2),
        row(gap_cv=0.19),
        row(repeated_amount_share=0.49),
        row(repeated_amount_share=0.5),
        row(ua_automation=1.0),
        row(ua_unknown=1.0, campaign_count=12.0),
    ])  # fmt: skip
    assert rule_flags(x).tolist() == [False, False, True, False, True, False, True, True, False]
