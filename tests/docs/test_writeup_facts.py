"""Tests of the facts in docs/writeup.md, the draft of the Kaggle write-up (B-134).

test_check_writeup.py tests the check script on small files. These tests read the real draft: a second count of the
words, the numbers against the manifests of the models, the open marks, and the faults that the tester found.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_writeup_facts.py
"""

from __future__ import annotations

import json
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from typing import Any

import pytest
from check_submission import MARKDOWN, item_rows, parse, visible_text

ROOT = Path(__file__).resolve().parents[2]
DRAFT, SOURCES = ROOT / "docs/writeup.md", ROOT / "docs/writeup-sources.md"
RESULTS = ["Model", "Train / validation / test", "Test metric", "Best baseline", "Model"]


class PageText(HTMLParser):
    """The text of the page that a reader sees, without the tags."""

    def __init__(self) -> None:
        super().__init__()
        self.text = ""

    def handle_data(self, data: str) -> None:
        self.text += data


def draft_text() -> str:
    page = PageText()
    page.feed(MARKDOWN.render(DRAFT.read_text(encoding="utf-8")))
    return " ".join(page.text.split())


def table(path: Path, header: list[str]) -> list[list[str]]:
    return [[visible_text(cell.children) for cell in row] for row in item_rows(parse(path), header)]


def manifest(name: str) -> dict[str, Any]:
    return json.loads((ROOT / "ml/models" / name).read_text(encoding="utf-8"))


def numbers(cells: list[str]) -> list[float]:
    return [float(number.replace(",", "")) for number in re.findall(r"\d[\d,]*(?:\.\d+)?", " ".join(cells))]


def test_a_second_count_of_the_words_agrees_with_the_script() -> None:
    words = len([word for word in draft_text().split() if re.search(r"[^\W_]", word)])
    script = ROOT / "tests/docs/check_writeup.py"
    result = subprocess.run([sys.executable, script], cwd=ROOT, capture_output=True, text=True, check=False)
    assert words <= 1500
    assert result.stdout.startswith(f"words: {words} of 1500\n"), result.stdout


def test_the_validation_table_has_the_numbers_of_the_manifests() -> None:
    photo, adoption = manifest("manifest.json"), manifest("adoption-manifest.json")
    species, bot = manifest("species-manifest.json"), manifest("bot-manifest.json")
    mean, ridge = (photo["test_metrics"][name]["rmse"] for name in ("mean score", "photo model (DINOv2 + ridge)"))
    rule, model = (adoption["test_metrics"][name] for name in ("species and age rule", "adoption model (ridge)"))
    fixed, bots = (bot["test_metrics"][name] for name in ("rule baseline", "model"))
    assert [numbers(row) for row in table(DRAFT, RESULTS)] == [
        [*photo["sizes"].values(), mean, ridge],
        [*adoption["sizes"].values(), rule["qwk"], model["qwk"]],
        [rule["accuracy"], model["accuracy"]],
        [*species["sizes"].values(), species["goal_accuracy"], species["test_metrics"]["accuracy"]],
        [*bot["sizes"].values(), fixed["precision"], bots["precision"]],
        [fixed["recall"], bots["recall"]],
    ]


def test_the_long_wait_numbers_agree_with_the_manifest() -> None:
    wait = manifest("adoption-manifest.json")["high_wait_test"]
    text = draft_text()
    assert f"{wait['precision']:.1%}".replace("%", " % truly had one") in text
    assert f"It finds {wait['recall']:.1%}".replace("%", " % of the animals with a long wait") in text


def test_each_open_mark_has_one_row_in_the_list_of_open_marks() -> None:
    marks = [mark.casefold() for mark in re.findall(r"\[TO DO: ([^\]]+)\]", draft_text())]
    rows = [name.casefold() for name, _ in table(SOURCES, ["Open mark", "Who or what gives the fact"])]
    assert [sum(mark.startswith(row) for row in rows) for mark in marks] == [1] * len(marks)
    assert [sum(mark.startswith(row) for mark in marks) for row in rows] == [1] * len(rows)


@pytest.mark.parametrize("fact", ["verified need", "no Gemini call"])
def test_the_list_of_sources_has_a_row_for_the_fact(fact: str) -> None:
    assert fact in draft_text()
    assert any(fact in row[0] for row in table(SOURCES, ["Fact", "Section", "Source"]))


@pytest.mark.parametrize(
    "statement",
    [
        # The gate only stops the suggestion of the type. The shelter can use each photo.
        pytest.param(r"\brefuses photos\b", id="the gate refuses a photo"),
        # QWK and the accuracy do not measure the order of the animals.
        pytest.param(r"\border of the animals is better\b|\bbetter order\b", id="a better order of the animals"),
    ],
)
def test_the_draft_and_its_sources_do_not_have_the_incorrect_statement(statement: str) -> None:
    facts = [row[0] for row in table(SOURCES, ["Fact", "Section", "Source"])]
    assert [text for text in [draft_text(), *facts] if re.search(statement, text)] == []
