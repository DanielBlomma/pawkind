"""B-72 criterion 3 (tester): a script at full speed is the most usual bot, so the committed model
must flag it. The app has 8 open campaigns, thus a script cannot visit more."""

import json
from pathlib import Path

import pytest

from bot_predict import flag, load_model, score, session_features

MODELS = Path(__file__).resolve().parents[2] / "ml/models"
MANIFEST = json.loads((MODELS / "bot-manifest.json").read_text(encoding="utf-8"))
MODEL = load_model(MODELS / MANIFEST["file"], MANIFEST["sha256"])


class NotFlagged(AssertionError):
    """The model gives the session no flag: the known issue B-97 (B-88)."""


def clicks(n: int, gap: float) -> list[dict]:
    return [
        {"time": i * gap, "kind": "click", "campaign": f"c{i % 8}", "amount": None}
        for i in range(n)
    ]


@pytest.mark.xfail(strict=True, raises=NotFlagged, reason="B-97: a fast script gets no flag (B-88)")
@pytest.mark.parametrize("gap", [0.0, 0.05, 0.2, 0.5])
@pytest.mark.parametrize("agent", ["curl/8.11.0", "python-requests/2.32.3"])
def test_a_regular_script_with_a_tool_user_agent_is_flagged(gap: float, agent: str) -> None:
    features = session_features(clicks(12, gap), agent)
    if not flag(MODEL, features):
        raise NotFlagged(f"score {score(MODEL, features):.3g} at {gap} s")
