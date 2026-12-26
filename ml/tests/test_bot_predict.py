"""The features, the user agent class and the flag of bot_predict.py (notebook 05)."""

import ast
import hashlib
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

from bot_model import bot_model, save_model
from bot_predict import FEATURES, flag, load_model, score, session_features, ua_class

ROOT = Path(__file__).resolve().parents[2]
BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0"


def event(time, kind="click", campaign="a", amount=None):
    return {"time": time, "kind": kind, "campaign": campaign, "amount": amount}


def test_a_regular_session_gives_the_documented_values():
    events = [event(30, campaign="b"), event(0), event(10), event(20, campaign="b")]
    assert session_features(events, BROWSER) == {
        "events_per_minute": 6.0,
        "median_gap_seconds": 10.0,
        "gap_cv": 0.0,
        "repeated_amount_share": 0.0,
        "campaign_count": 2.0,
        "ua_automation": 0.0,
        "ua_unknown": 0.0,
    }


def test_the_keys_are_the_documented_features_in_their_order():
    assert list(session_features([event(0)], BROWSER)) == list(FEATURES)


@pytest.mark.parametrize(
    ("times", "rate", "median", "cv"),
    [
        ([5.0], 0.0, 1800.0, 1.0),  # One event: no gap.
        ([0.0, 5.0], 12.0, 5.0, 1.0),  # Two events: one gap, so no regularity.
        ([0.0, 0.2, 0.4], 60.0, 0.2, 0.0),  # The rate is at most 60.
        ([0.0, 0.5, 1.0, 1.5], 60.0, 0.5, 0.0),  # Also with a duration above 1 s.
        ([3.0, 3.0, 3.0], 60.0, 0.0, 0.0),  # Mean gap 0.
        ([0.0, 10.0, 40.0], 3.0, 20.0, 0.5),  # Gaps 10 and 30: std 10, mean 20.
    ],
)
def test_the_gap_features_of_short_sessions(times, rate, median, cv):
    values = session_features([event(t) for t in times], BROWSER)
    assert values["events_per_minute"] == pytest.approx(rate)
    assert values["median_gap_seconds"] == pytest.approx(median)
    assert values["gap_cv"] == pytest.approx(cv)


def test_repeated_amounts_count_only_donations():
    donations = [event(i, "donation", amount=a) for i, a in enumerate([5, 5, 5, 10])]
    clicks = [event(9), event(10, "share")]
    assert session_features(donations + clicks, BROWSER)["repeated_amount_share"] == 0.5
    assert session_features(clicks, BROWSER)["repeated_amount_share"] == 0.0
    one = [event(0, "donation", amount=20)]
    assert session_features(one, BROWSER)["repeated_amount_share"] == 0.0


@pytest.mark.parametrize(
    ("agent", "kind"),
    [
        (None, "unknown"),
        ("", "unknown"),
        ("  \t", "unknown"),
        ("python-requests/2.32.3", "automation"),
        ("curl/8.11.0", "automation"),
        ("Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/131.0 Safari/537.36", "automation"),
        ("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "automation"),
        (BROWSER, "browser"),
    ],
)
def test_the_user_agent_class(agent, kind):
    assert ua_class(agent) == kind
    values = session_features([event(0)], agent)
    assert (values["ua_automation"], values["ua_unknown"]) == (
        float(kind == "automation"),
        float(kind == "unknown"),
    )


def test_the_module_imports_only_the_standard_library():
    tree = ast.parse((ROOT / "ml/notebooks/bot_predict.py").read_text(encoding="utf-8"))
    names = {a.name.split(".")[0] for n in ast.walk(tree) if isinstance(n, ast.Import)
             for a in n.names}  # fmt: skip
    names |= {n.module.split(".")[0] for n in ast.walk(tree) if isinstance(n, ast.ImportFrom)}
    assert names and names <= set(sys.stdlib_module_names)


def fitted(tmp_path):
    rng = np.random.default_rng(3)
    x = pd.DataFrame(rng.normal(size=(300, len(FEATURES))) * 5 + 2, columns=list(FEATURES))
    y = (x["campaign_count"] + rng.normal(size=300) > 2).astype(int)
    model = bot_model().fit(x, y)
    return model, x, save_model(model, 0.5, tmp_path)


def test_the_model_file_gives_the_scores_of_the_model(tmp_path):
    model, x, path = fitted(tmp_path)
    saved = json.loads(path.read_text(encoding="utf-8"))
    mine = [score(saved, row) for row in x.to_dict("records")]
    assert np.abs(np.array(mine) - model.predict_proba(x)[:, 1]).max() < 1e-12
    assert [flag(saved, row) for row in x.to_dict("records")] == [s >= 0.5 for s in mine]


def test_load_model_needs_the_sha256_of_the_manifest(tmp_path):
    _, _, path = fitted(tmp_path)
    good = hashlib.sha256(path.read_bytes()).hexdigest()
    assert load_model(path, good)["threshold"] == 0.5
    with pytest.raises(ValueError, match="SHA-256"):
        load_model(path, "0" * 64)
    path.write_text(path.read_text(encoding="utf-8").replace("0.5", "0.1"), encoding="utf-8")
    with pytest.raises(ValueError, match="SHA-256"):
        load_model(path, good)
