"""The results of notebook 04 in the report are those of the model manifest (T13, tester).

A new run of the notebook changes the manifest. Then the table and the verdict must change too.
The test compares numbers, not sentences.
"""

import json
import re
from pathlib import Path

from markdown_it import MarkdownIt

ML = Path(__file__).resolve().parents[1]
REPORT = (ML / "notebooks/results-real-data.md").read_text("utf-8")
METRICS = json.loads((ML / "models/adoption-manifest.json").read_text("utf-8"))["test_metrics"]
SECTION = REPORT.split("\n## Notebook 04 ")[1].split("\n## ")[0]
TEXTS = [
    token.content
    for token in MarkdownIt("commonmark").enable("table").parse(SECTION)
    if token.type == "inline"
]
COLUMNS = ["Model", "QWK", "QWK 95 % interval", "Accuracy", "Accuracy 95 % interval"]


def test_the_table_gives_the_metrics_of_the_manifest() -> None:
    cells = []
    for name, m in METRICS.items():
        cells += [name, f"{m['qwk']:.3f}", f"{m['qwk_low']:.3f} – {m['qwk_high']:.3f}"]
        cells += [f"{m['accuracy']:.3f}", f"{m['accuracy_low']:.3f} – {m['accuracy_high']:.3f}"]
    start = TEXTS.index("QWK") - 1
    assert TEXTS[start : start + len(COLUMNS) + len(cells)] == COLUMNS + cells


def test_the_verdict_gives_the_qwk_and_the_accuracy_of_the_model_and_then_of_the_rule() -> None:
    (verdict,) = [text for text in TEXTS if text.startswith("Verdict")]
    model, rule = METRICS["adoption model (ridge)"], METRICS["species and age rule"]
    values = [m[metric] for metric in ("qwk", "accuracy") for m in (model, rule)]
    assert re.findall(r"\d\.\d+", verdict) == [f"{value:.3f}" for value in values]
