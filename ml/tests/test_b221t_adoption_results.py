"""The metrics table of notebook 04 in the report is that of the model manifest (T13, tester).

A new run of the notebook changes the manifest. Then the table must change too.
"""

import json
from pathlib import Path

from markdown_it import MarkdownIt
from markdown_it.tree import SyntaxTreeNode

ML = Path(__file__).resolve().parents[1]
REPORT = (ML / "notebooks/results-real-data.md").read_text("utf-8")
METRICS = json.loads((ML / "models/adoption-manifest.json").read_text("utf-8"))["test_metrics"]
COLUMNS = ["Model", "QWK", "QWK 95 % interval", "Accuracy", "Accuracy 95 % interval"]


def tables(markdown: str) -> list[list[list[str]]]:
    """The rows of each table, with the row of the column names first."""
    root = SyntaxTreeNode(MarkdownIt("commonmark").enable("table").parse(markdown))
    return [
        [[cell.children[0].content for cell in row.children] for part in t for row in part]
        for t in root.children
        if t.type == "table"
    ]


def test_the_table_has_one_row_for_each_model_with_the_metrics_of_the_manifest() -> None:
    section = REPORT.split("\n## Notebook 04 ")[1].split("\n## ")[0]
    ((columns, *rows),) = [table for table in tables(section) if "QWK" in table[0]]
    assert columns == COLUMNS
    assert sorted(rows) == sorted(
        [
            name,
            f"{m['qwk']:.3f}",
            f"{m['qwk_low']:.3f} – {m['qwk_high']:.3f}",
            f"{m['accuracy']:.3f}",
            f"{m['accuracy_low']:.3f} – {m['accuracy_high']:.3f}",
        ]
        for name, m in METRICS.items()
    )
