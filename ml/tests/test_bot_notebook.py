"""Run 05-bots.ipynb in a temp copy of the repo and check it against the committed files.

My own numbers come from the committed model file and bot_predict.py, not from the
notebook. The run needs no data, no token and no download.
"""

import hashlib
import json
import re
from pathlib import Path

import nbformat
import numpy as np
import pytest
from nbclient import NotebookClient
from notebook02_data import cell_text, copy_project, errors

from bot_data import TYPES, generate
from bot_model import SEED, SESSIONS, choose_threshold, feature_table, rates, rule_flags, split
from bot_predict import FEATURES, load_model, score

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / "ml/models"
MANIFEST = json.loads((MODELS / "bot-manifest.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def run(tmp_path_factory):
    repo = tmp_path_factory.mktemp("repo")
    notebooks = copy_project(repo)
    notebook = nbformat.read(notebooks / "05-bots.ipynb", as_version=4)
    resources = {"metadata": {"path": notebooks}}
    NotebookClient(notebook, timeout=600, allow_errors=True, resources=resources).execute()
    return notebook, repo / "ml/models"


@pytest.fixture(scope="module")
def mine():
    """The scores of the committed model file and the rule flags, for each session."""
    sessions, events = generate(SESSIONS, SEED)
    x = feature_table(sessions, events)
    y = sessions.set_index("session")["is_bot"]
    model = load_model(MODELS / MANIFEST["file"], MANIFEST["sha256"])
    scores = np.array([score(model, r) for r in x.to_dict("records")])
    return {"y": y, "part": split(y), "scores": scores, "rules": rule_flags(x), "model": model}


def test_the_notebook_runs_to_the_end(run):
    notebook, models = run
    assert errors(notebook) == []
    assert all(c.execution_count for c in notebook.cells if c.cell_type == "code")
    assert sorted(p.name for p in models.iterdir()) == [MANIFEST["file"], "bot-manifest.json"]


def test_the_notebook_documents_the_synthetic_data_and_its_limits(run):
    text = "\n".join(c.source for c in run[0].cells if c.cell_type == "markdown")
    needed = [
        *TYPES,
        "fixed seed (2024)",
        "No public bot-traffic dataset is used",
        "The limits of this result",
        "never blocks, deletes or changes a donation",
    ]
    assert [words for words in needed if words.lower() not in text.lower()] == []
    shown = cell_text(run[0], "for name, definition in FEATURES.items()")
    assert all(f"{name}: {text}" in shown for name, text in FEATURES.items())


def test_the_committed_manifest_matches_the_committed_model_file():
    data = (MODELS / MANIFEST["file"]).read_bytes()
    assert MANIFEST["file"] == f"bot-logreg-{MANIFEST['version']}.model.json"
    assert MANIFEST["sha256"] == hashlib.sha256(data).hexdigest()
    model = json.loads(data)
    assert model["version"] == MANIFEST["version"]
    assert model["threshold"] == MANIFEST["threshold"]
    assert model["features"] == list(MANIFEST["features"]) == list(FEATURES)
    assert MANIFEST["features"] == FEATURES
    assert MANIFEST["data"]["source"] == "synthetic"


def test_the_run_makes_the_committed_model_again(run):
    models = run[1]
    made = json.loads((models / MANIFEST["file"]).read_text(encoding="utf-8"))
    committed = json.loads((MODELS / MANIFEST["file"]).read_text(encoding="utf-8"))
    for key in ["mean", "scale", "coef", "intercept", "threshold"]:
        assert made[key] == pytest.approx(committed[key], rel=1e-6), key
    manifest = json.loads((models / "bot-manifest.json").read_text(encoding="utf-8"))
    sha = hashlib.sha256((models / MANIFEST["file"]).read_bytes()).hexdigest()
    assert manifest["sha256"] == sha
    assert manifest["test_metrics"] == MANIFEST["test_metrics"]
    assert manifest["fpr_check"] == MANIFEST["fpr_check"]


def test_the_threshold_comes_from_the_validation_set(mine):
    validation = (mine["part"] == "validation").to_numpy()
    threshold = choose_threshold(mine["y"][validation], mine["scores"][validation])
    assert threshold == pytest.approx(MANIFEST["threshold"], rel=1e-9)
    assert MANIFEST["sizes"] == mine["part"].value_counts().to_dict()


def test_the_test_metrics_are_my_own_numbers(mine, run):
    test = (mine["part"] == "test").to_numpy()
    y = mine["y"][test]
    flags = {
        "model": mine["scores"][test] >= MANIFEST["threshold"],
        "rule baseline": mine["rules"][test],
    }
    shown = cell_text(run[0], "results = {")
    for name, flagged in flags.items():
        metrics = MANIFEST["test_metrics"][name]
        assert (metrics["n"], metrics["bots"]) == (test.sum(), y.sum())
        for rate, value in rates(y, flagged).items():
            assert (
                metrics[f"{rate}_low"]
                <= metrics[rate]
                == round(value, 3)
                <= metrics[f"{rate}_high"]
            )
        line = re.search(rf"^{name}\s+(.*)$", shown, re.MULTILINE)[1].split()
        assert [float(v) for v in line[2:]] == pytest.approx(
            [
                metrics[k]
                for k in [
                    "precision",
                    "precision_low",
                    "precision_high",
                    "recall",
                    "recall_low",
                    "recall_high",
                    "fpr",
                    "fpr_low",
                    "fpr_high",
                ]
            ]  # fmt: skip
        )
