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
from check_submission import MARKDOWN, item_rows, links, parse, visible_text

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


def section(heading: str) -> str:
    """The Markdown under a heading of the draft. The first section has the title of the draft."""
    parts = re.split(r"^#+ ", DRAFT.read_text(encoding="utf-8"), flags=re.MULTILINE)
    return next(" ".join(body.split()) for name, _, body in (part.partition("\n") for part in parts) if name == heading)


def test_a_second_count_of_the_words_agrees_with_the_script() -> None:
    words = len([word for word in draft_text().split() if re.search(r"[^\W_]", word)])
    script = ROOT / "tests/docs/check_writeup.py"
    result = subprocess.run([sys.executable, script], cwd=ROOT, capture_output=True, text=True, check=False)
    assert words <= 1500
    assert result.stdout.startswith(f"words: {words} of 1500\n"), result.stdout


def sizes(manifest: dict[str, Any], unit: str) -> str:
    return " / ".join(f"{manifest['sizes'][name]:,}" for name in ("train", "validation", "test")) + f" {unit}"


def test_the_validation_table_agrees_with_the_manifests() -> None:
    photo, adoption = manifest("manifest.json"), manifest("adoption-manifest.json")
    species, bot = manifest("species-manifest.json"), manifest("bot-manifest.json")
    mean, ridge = (photo["test_metrics"][name]["rmse"] for name in ("mean score", "photo model (DINOv2 + ridge)"))
    rule, model = (adoption["test_metrics"][name] for name in ("species and age rule", "adoption model (ridge)"))
    fixed, bots = (bot["test_metrics"][name] for name in ("rule baseline", "model"))
    goal, accuracy = species["goal_accuracy"], species["test_metrics"]["accuracy"]
    animals, visits = sizes(adoption, "animals"), sizes(bot, "synthetic visits")
    assert table(DRAFT, RESULTS) == [
        ["Photo", sizes(photo, "photos"), "RMSE (lower is better)", f"{mean}, mean score", f"{ridge}"],
        ["Adoption-wait", animals, "QWK (higher is better)", f"{rule['qwk']}, species and age rule", f"{model['qwk']}"],
        ["Adoption-wait", "the same", "Accuracy", f"{rule['accuracy']}, the same rule", f"{model['accuracy']}"],
        ["Cat or dog", sizes(species, "animals"), "Accuracy", f"no baseline, goal {goal}", f"{accuracy}"],
        ["Bot", visits, "Precision", f"{fixed['precision']}, fixed rules", f"{bots['precision']}"],
        ["Bot", "the same", "Recall", f"{fixed['recall']}, fixed rules", f"{bots['recall']}"],
    ]


def test_the_long_wait_numbers_agree_with_the_manifest() -> None:
    wait = manifest("adoption-manifest.json")["high_wait_test"]
    text = draft_text()
    assert f"{wait['precision']:.1%}".replace("%", " % truly had one") in text
    assert f"It finds {wait['recall']:.1%}".replace("%", " % of the animals with a long wait") in text


def test_each_open_mark_has_one_row_in_the_list_of_open_marks() -> None:
    marks = re.findall(r"\[TO DO: ([^\]]+)\]", draft_text())
    rows = [name for name, _ in table(SOURCES, ["Open mark", "Who or what gives the fact"])]
    # The row of the expected funds has a shorter name than its mark.
    funds = "expected funds for each 1,000 active users"
    names = [funds if mark == f"{funds}, to compare with the cost" else mark for mark in marks]
    assert sorted(name.casefold() for name in names) == sorted(row.casefold() for row in rows)


TITLE = "PawKind: small gifts for shelter animals with a verified need"
LICENSES = "licenses.md#models-that-pawkind-trained"
NOTEBOOKS = "../ml/notebooks/"
API = "../services/api/app/"


# The four faults that the tester found: the section, the complete correct statement, and the source links of its rows.
@pytest.mark.parametrize(
    ("heading", "statement", "rows"),
    [
        pytest.param(
            TITLE,
            "The need of a new campaign is verified when a moderator approves it with a stored evidence file.",
            {
                "PawKind is for a verified need of an animal": ["personas.md#4-shelter-or-rescuer"],
                "A new campaign has a verified need when a moderator approves it with a stored evidence file": [
                    f"{API}moderation/decisions.py"
                ],
            },
            id="a verified need",
        ),
        pytest.param(
            "The models",
            "- **Cat or dog model.** It suggests the type of animal for a new campaign photo. A second small model, the "
            "gate, stops the suggestion when it finds no cat or dog. The shelter can always select the type. - **Bot",
            {
                "The cat or dog model suggests the type. The gate stops the suggestion when it finds no cat or dog": [
                    LICENSES,
                    f"{API}species/routes.py",
                ],
                "The shelter can always select the type": [
                    LICENSES,
                    f"{NOTEBOOKS}results-species-gate.md#the-method",
                ],
            },
            id="the gate stops only the suggestion",
        ),
        pytest.param(
            "The limits",
            "- **The adoption-wait model has almost the same accuracy as the simple rule.** Its agreement on the ordered "
            "wait classes is better. Of the test animals",
            {
                "The adoption-wait model has almost the same accuracy as the rule, and a better agreement on the ordered "
                "wait classes": [f"{NOTEBOOKS}results-real-data.md#notebook-04-adoption-wait-model"],
            },
            id="the agreement on the wait classes",
        ),
        pytest.param(
            "The cost",
            "- A public campaign page reads saved data and makes no Gemini call. - The app",
            {
                "A public campaign page reads saved data and makes no Gemini call": [
                    f"{API}campaigns/routes.py",
                    "architecture.md#the-workflows",
                ],
            },
            id="no Gemini call",
        ),
    ],
)
def test_the_corrected_statement_and_its_rows(heading: str, statement: str, rows: dict[str, list[str]]) -> None:
    anchor = re.sub(r"[^\w\- ]", "", heading.lower()).replace(" ", "-")
    expected = {fact: ([f"writeup.md#{anchor}"], sources) for fact, sources in rows.items()}
    found = item_rows(parse(SOURCES), ["Fact", "Section", "Source"])
    assert statement in section(heading)
    assert {
        fact: (links([row[1]]), links([row[2]])) for row in found if (fact := visible_text(row[0].children)) in rows
    } == expected
