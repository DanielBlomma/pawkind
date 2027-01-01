"""The data tables name all data that the browser tab keeps of a demo draft (B-196).

tests/e2e/specs/b196t/kept-data.spec.ts proves the data in the browser. Each of the two keys also has "count", the number
of the changes of the text. These tests read the rows of the two keys in the three documents.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_draft_data_rows.py
"""

from __future__ import annotations

import re
from pathlib import Path

import pytest
from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parents[2]
ENGLISH = r"number of (the )?(text )?changes"
MALAY = r"bilangan perubahan"
DOCUMENTS = {
    "docs/task-scripts.md": ENGLISH,
    "docs/usability/consent-form-en.md": ENGLISH,
    "docs/usability/consent-form-ms.md": MALAY,
}
KEYS = ["pawkind-draft-copy-{id}", "pawkind-demo-unsaved"]


def data_row(path: str, key: str) -> str:
    """The one table row that gives the key as the place of the data."""
    tokens = (
        MarkdownIt().enable("table").parse((ROOT / path).read_text(encoding="utf-8"))
    )
    rows: list[str] = []
    for token in tokens:
        if token.type == "tr_open":
            rows.append("")
        elif token.type == "inline" and rows:
            rows[-1] += token.content + "\n"
    found = [row for row in rows if f"`{key}`" in row]
    assert len(found) == 1, f"{path} must have one row for {key}"
    return found[0]


@pytest.mark.parametrize("key", KEYS)
@pytest.mark.parametrize("path", DOCUMENTS)
def test_the_row_names_the_number_of_the_text_changes(path: str, key: str) -> None:
    assert re.search(DOCUMENTS[path], data_row(path, key), re.IGNORECASE), (
        f"{path}: the row of {key} does not name it"
    )
