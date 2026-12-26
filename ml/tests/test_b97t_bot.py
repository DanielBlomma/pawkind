"""B-97 (tester): the retrained bot model flags fast scripts on 4 and 8 campaigns, and the
manifest has the metrics that the committed model file gives on the held-out sessions."""

import hashlib
import json
import math
import re
from pathlib import Path

import pytest

from bot_data import generate
from bot_model import MAX_VALIDATION_FPR, SEED, SESSIONS, split
from bot_predict import flag, load_model, score, session_features

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "ml/models"
MANIFEST = json.loads((MODELS / "bot-manifest.json").read_text(encoding="utf-8"))
MODEL = load_model(MODELS / MANIFEST["file"], MANIFEST["sha256"])


@pytest.mark.parametrize("campaigns", [4, 8])
@pytest.mark.parametrize("n", [12, 30])
@pytest.mark.parametrize("gap", [0.0, 0.05, 0.2, 0.5])
@pytest.mark.parametrize("agent", ["curl/8.11.0", "python-requests/2.32.3"])
def test_a_fast_tool_script_on_many_campaigns_is_flagged(
    campaigns: int, n: int, gap: float, agent: str
) -> None:
    events = [
        {"time": i * gap, "kind": "click", "campaign": f"c{i % campaigns}", "amount": None}
        for i in range(n)
    ]
    features = session_features(events, agent)
    assert flag(MODEL, features), f"score {score(MODEL, features):.3g}"


KNOWN_LIMIT = pytest.mark.xfail(
    strict=True,
    raises=AssertionError,
    reason="Accepted limit of notebook 05: 30 clicks on 4 campaigns, one slow gap of 0.3 s",
)


@pytest.mark.parametrize(
    ("first_gap", "n", "campaigns"),
    [
        (0.1, 12, 4),
        (0.1, 12, 8),
        (0.1, 30, 4),
        (0.1, 30, 8),
        (0.3, 12, 4),
        (0.3, 12, 8),
        pytest.param(0.3, 30, 4, marks=KNOWN_LIMIT),
        (0.3, 30, 8),
    ],
)
def test_a_fast_tool_script_with_one_slow_request_is_flagged(
    first_gap: float, n: int, campaigns: int
) -> None:
    """The first request is slow and the others come each 10 ms, thus the rhythm is irregular."""
    times = [0.0, *(first_gap + 0.01 * i for i in range(n - 1))]
    events = [
        {"time": time, "kind": "click", "campaign": f"c{i % campaigns}", "amount": None}
        for i, time in enumerate(times)
    ]
    features = session_features(events, "curl/8.11.0")
    assert flag(MODEL, features), f"score {score(MODEL, features):.3g}"


def flagged(features: dict[str, float]) -> bool:
    """The flag from the numbers of the model file, without score() and flag()."""
    parts = zip(MODEL["features"], MODEL["mean"], MODEL["scale"], MODEL["coef"], strict=True)
    z = MODEL["intercept"] + math.fsum(c * (features[f] - m) / s for f, m, s, c in parts)
    return 1 / (1 + math.exp(-z)) >= MANIFEST["threshold"]


def test_the_manifest_has_the_held_out_metrics_of_the_retrained_model() -> None:
    version = tuple(int(part) for part in MANIFEST["version"].split("."))
    assert version > (1, 0, 0)
    assert MODEL["version"] == MANIFEST["version"]
    assert MANIFEST["max_validation_fpr"] == MAX_VALIDATION_FPR == 0.01

    sessions, events = generate(SESSIONS, SEED)
    part = split(sessions.set_index("session")["is_bot"])
    held_out = sessions[sessions["session"].map(part) == "test"]
    groups = events.groupby("session")
    counts = {(bot, hit): 0 for bot in (0, 1) for hit in (False, True)}
    for row in held_out.itertuples():
        records = groups.get_group(row.session).to_dict("records")
        counts[row.is_bot, flagged(session_features(records, row.user_agent))] += 1

    bots, humans = counts[1, True] + counts[1, False], counts[0, True] + counts[0, False]
    metrics = MANIFEST["test_metrics"]["model"]
    assert (metrics["n"], metrics["bots"]) == (bots + humans, bots)
    assert metrics["precision"] == round(counts[1, True] / (counts[1, True] + counts[0, True]), 3)
    assert metrics["recall"] == round(counts[1, True] / bots, 3)
    assert metrics["fpr"] == round(counts[0, True] / humans, 3)


def test_the_text_of_notebook_05_has_the_metrics_and_the_version_of_the_manifest() -> None:
    """The committed notebook has no cell outputs, so its text reports the results."""
    notebook = json.loads((ROOT / "ml/notebooks/05-bots.ipynb").read_text(encoding="utf-8"))
    cells = ["".join(c["source"]) for c in notebook["cells"] if c["cell_type"] == "markdown"]
    [results] = [text for text in cells if "| Method | Precision | Recall | FPR |" in text]
    assert MANIFEST["version"] == "1.2.0"
    assert "The run of version 1.2.0 gave these results." in results
    rows = re.findall(
        r"^\| ([a-z ]+) \| ([\d.]+) \| ([\d.]+) \| ([\d.]+) \|$", results, re.MULTILINE
    )
    assert len(rows) == len(MANIFEST["test_metrics"])
    names = ("precision", "recall", "fpr")
    assert {name: tuple(map(float, values)) for name, *values in rows} == {
        name: tuple(metrics[key] for key in names)
        for name, metrics in MANIFEST["test_metrics"].items()
    }
    check = MANIFEST["fpr_check"]
    [more] = [text for text in cells if text.startswith("### The false positive rate on more")]
    assert f"We selected the seed {check['seed']}" in more
    flags = f"{check['false_flags']} of {check['human_sessions']:,} human sessions ({check['fpr']})"
    assert f"The model flags {flags}" in more


@pytest.mark.parametrize("folder", ["ml/models", "services/api/app/bot"])
def test_the_manifest_has_the_sha_256_of_the_model_file(folder: str) -> None:
    manifest = json.loads((ROOT / folder / "bot-manifest.json").read_text(encoding="utf-8"))
    assert manifest == MANIFEST
    assert manifest["file"] == "bot-logreg-1.2.0.model.json"
    data = (ROOT / folder / manifest["file"]).read_bytes()
    assert hashlib.sha256(data).hexdigest() == manifest["sha256"]
