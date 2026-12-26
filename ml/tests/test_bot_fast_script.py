"""B-72 criterion 3 (tester): a script at full speed is the most usual bot, so the committed model
must flag it. The app has 8 open campaigns, thus a script cannot visit more. A donor who clicks a
campaign two times quickly must get no flag (B-97)."""

import json
from pathlib import Path

import pytest

from bot_data import BROWSERS
from bot_predict import flag, load_model, score, session_features

MODELS = Path(__file__).resolve().parents[2] / "ml/models"
MANIFEST = json.loads((MODELS / "bot-manifest.json").read_text(encoding="utf-8"))
MODEL = load_model(MODELS / MANIFEST["file"], MANIFEST["sha256"])


def clicks(n: int, gap: float) -> list[dict]:
    return [
        {"time": i * gap, "kind": "click", "campaign": f"c{i % 8}", "amount": None}
        for i in range(n)
    ]


@pytest.mark.parametrize("gap", [0.0, 0.05, 0.2, 0.5])
@pytest.mark.parametrize("agent", ["curl/8.11.0", "python-requests/2.32.3"])
def test_a_regular_script_with_a_tool_user_agent_is_flagged(gap: float, agent: str) -> None:
    features = session_features(clicks(12, gap), agent)
    assert flag(MODEL, features), f"score {score(MODEL, features):.3g} at {gap} s"


@pytest.mark.parametrize("n", [6, 12, 300])
@pytest.mark.parametrize("gap", [0.0, 0.5])
@pytest.mark.parametrize("agent", ["curl/8.11.0", BROWSERS[0]])
def test_a_fast_script_is_flagged_at_each_length(n: int, gap: float, agent: str) -> None:
    features = session_features(clicks(n, gap), agent)
    assert flag(MODEL, features), f"score {score(MODEL, features):.3g} with {n} clicks"


@pytest.mark.parametrize("n", [12, 30])
@pytest.mark.parametrize("slow", [1, 7])
@pytest.mark.parametrize("extra", [0.09, 0.15])
@pytest.mark.parametrize("agent", ["curl/8.11.0", "python-requests/2.32.3"])
def test_a_fast_script_with_an_irregular_rhythm_is_flagged(
    n: int, slow: int, extra: float, agent: str
) -> None:
    """The answers come after 12 ms, but one request is slow. The script visits 4 campaigns."""
    events = [
        {"time": i * 0.012 + (extra if i >= slow else 0), "kind": "click",
         "campaign": f"c{i % 4}", "amount": None}
        for i in range(n)
    ]  # fmt: skip
    features = session_features(events, agent)
    assert features["gap_cv"] > 1, "The rhythm of the test must be irregular"
    assert flag(MODEL, features), f"score {score(MODEL, features):.3g}"


@pytest.mark.parametrize("gap", [0.0, 0.05, 0.3, 0.9])
@pytest.mark.parametrize("donates", [False, True])
@pytest.mark.parametrize("agent", BROWSERS)
def test_a_donor_who_clicks_a_campaign_two_times_quickly_is_not_flagged(
    gap: float, donates: bool, agent: str
) -> None:
    events = [
        {"time": time, "kind": "click", "campaign": "c1", "amount": None} for time in (0.0, gap)
    ]
    if donates:
        events.append({"time": 45.0, "kind": "donation", "campaign": "c1", "amount": 25.0})
    features = session_features(events, agent)
    assert not flag(MODEL, features), f"score {score(MODEL, features):.3g} at {gap} s"
