"""Tests of check_submission.py (B-137): the real checklist passes, and each case has one fault that the check must find.

Each case changes one cell or one row in a temporary copy of the documents. The check must exit 1 and print only the
FAIL line of that fault, thus no other fault can be the cause.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_check_submission.py
"""

from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
CHECKLIST = "docs/submission-checklist.md"
OVERVIEW = "https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview"
STATUS, RULE, PROOF = 1, 2, 3


@pytest.fixture(scope="module")
def copy(tmp_path_factory: pytest.TempPathFactory) -> Path:
    """A copy of all tracked files, because the checklist can link to each of them."""
    folder = tmp_path_factory.mktemp("repo")
    names = subprocess.run(["git", "ls-files", "-z"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    for name in names.split("\0")[:-1]:
        (folder / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(ROOT / name, folder / name)
    return folder


@pytest.fixture
def repo(copy: Path) -> Path:
    """The copy with the real checklist, thus no change of an earlier case stays."""
    shutil.copy(ROOT / CHECKLIST, copy / CHECKLIST)
    return copy


def run_check(repo: Path) -> tuple[int, str]:
    script = ROOT / "tests/docs/check_submission.py"
    result = subprocess.run([sys.executable, script, CHECKLIST], cwd=repo, capture_output=True, text=True, check=False)
    return result.returncode, result.stdout + result.stderr


def change_row(repo: Path, item: str, column: int | None, value: str = "") -> None:
    """Give one cell of the row of the item a new value, or remove the row when the column is None."""
    path = repo / CHECKLIST
    lines = path.read_text(encoding="utf-8").splitlines(keepends=True)
    [index] = [number for number, line in enumerate(lines) if line.startswith(f"| {item} |")]
    cells = lines[index].strip().strip("|").split(" | ")
    assert len(cells) == 5
    if column is None:
        lines[index] = ""
    else:
        cells[column] = value
        lines[index] = "| " + " | ".join(cell.strip() for cell in cells) + " |\n"
    path.write_text("".join(lines), encoding="utf-8")


def test_the_real_checklist_passes(repo: Path) -> None:
    assert run_check(repo) == (0, f"ok: {CHECKLIST}\n")


@pytest.mark.parametrize(
    ("item", "column", "value", "error"),
    [
        pytest.param(
            "Cover image",
            None,
            "",
            "item 'Cover image' is missing (plan section 11: 'Cover image and product screenshots')",
            id="an item is missing",
        ),
        pytest.param(
            "Cover image",
            STATUS,
            "almost done",
            "item 'Cover image': status 'almost done' is not one of ['Daniel confirms', 'done', 'not done']",
            id="a status is not permitted",
        ),
        pytest.param(
            "Cover image",
            RULE,
            "The media gallery has a cover image.",
            "item 'Cover image': no link to the official rule",
            id="a row has no link",
        ),
        pytest.param(
            "Architecture documentation",
            PROOF,
            "[architecture.md](no-such-file.md)",
            "the link 'no-such-file.md' has no file in the repo",
            id="a link goes to a file that does not exist",
        ),
        pytest.param(
            "Architecture documentation",
            PROOF,
            "[architecture.md](architecture.md#no-such-heading)",
            "the link 'architecture.md#no-such-heading' has no heading",
            id="a link goes to a heading that does not exist",
        ),
        pytest.param(
            "Architecture documentation",
            PROOF,
            "architecture.md",
            "item 'Architecture documentation': done, but no link to the proof",
            id="a done item has no proof link",
        ),
        pytest.param(
            "Architecture documentation",
            PROOF,
            f"[Overview]({OVERVIEW})",
            "item 'Architecture documentation': done, but no link to the proof",
            id="the rule page is not a proof",
        ),
        pytest.param(
            "Architecture documentation",
            PROOF,
            "[the checklist](#)",
            "item 'Architecture documentation': done, but no link to the proof",
            id="the checklist itself is not a proof",
        ),
    ],
)
def test_the_check_finds_the_fault(repo: Path, item: str, column: int | None, value: str, error: str) -> None:
    change_row(repo, item, column, value)
    assert run_check(repo) == (1, f"FAIL: {error}\n")
