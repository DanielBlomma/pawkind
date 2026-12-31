"""Tests of check_writeup.py (B-134): the real files pass, and each case has one fault that the check must find.

Each case starts from a small repo that passes. The check must then exit 1 and print only the FAIL line of the fault,
thus no other fault can be the cause.

Run from the repository root: uv run --locked --project ml pytest tests/docs/test_check_writeup.py
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
DRAFT, SOURCES = "docs/writeup.md", "docs/writeup-sources.md"
OK = f"ok: {DRAFT} and {SOURCES}\n"
# 14 words: 2 in the title, 3 in the text, 1 in the code, 4 in the table and 4 in the mark.
DRAFT_TEXT = "# The title\n\none\ntwo [three](https://example.org/a) `four`\n\n"
DRAFT_TEXT += "| a | b |\n| --- | --- |\n| c | d |\n\n[TO DO: a cost]\n"
MARK_LINE = "open: [TO DO: a cost]\n"
FACT_ROW = "| A fact | [The title](writeup.md#the-title) | [facts.md](facts.md#the-heading) |\n"
SOURCES_TEXT = f"# Sources\n\n| Fact | Section | Source |\n| --- | --- | --- |\n{FACT_ROW}"


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    (tmp_path / "docs").mkdir()
    (tmp_path / DRAFT).write_text(DRAFT_TEXT, encoding="utf-8")
    (tmp_path / SOURCES).write_text(SOURCES_TEXT, encoding="utf-8")
    (tmp_path / "docs/facts.md").write_text("# The heading\n", encoding="utf-8")
    return tmp_path


def run_check(repo: Path) -> tuple[int, str]:
    script = ROOT / "tests/docs/check_writeup.py"
    result = subprocess.run([sys.executable, script], cwd=repo, capture_output=True, text=True, check=False)
    return result.returncode, result.stdout + result.stderr


def test_the_real_files_pass() -> None:
    code, output = run_check(ROOT)
    assert code == 0, output
    assert output.endswith(OK)


def test_the_check_prints_the_words_and_the_open_marks(repo: Path) -> None:
    assert run_check(repo) == (0, f"words: 14 of 1500\n{MARK_LINE}{OK}")


def test_1500_words_pass_and_1501_words_fail(repo: Path) -> None:
    draft = repo / DRAFT
    draft.write_text(DRAFT_TEXT + "\n" + "word\n" * 1486, encoding="utf-8")
    assert run_check(repo) == (0, f"words: 1500 of 1500\n{MARK_LINE}{OK}")
    draft.write_text(DRAFT_TEXT + "\n" + "word\n" * 1487, encoding="utf-8")
    error = f"FAIL: {DRAFT} has 1501 words, the maximum is 1500\n"
    assert run_check(repo) == (1, f"words: 1501 of 1500\n{MARK_LINE}{error}")


def test_a_sign_alone_is_not_a_word(repo: Path) -> None:
    (repo / DRAFT).write_text(DRAFT_TEXT + "\n" + "word\n" * 1486 + "/\n", encoding="utf-8")
    assert run_check(repo) == (0, f"words: 1500 of 1500\n{MARK_LINE}{OK}")


HTML = {
    "blocks with no space between them": "<p>word</p><p>word</p>",
    "a hidden block": "<div hidden>two words</div>",
    "a list item with no end tag": "<ul><li hidden>one<li>two</ul>",
    "a tag in a text": "one <em>two",
    "a hidden image": 'one <img hidden alt="two" src="no-such-file.png">',
    "a link": 'one <a href="no-such-file.md">two</a>',
    "a comment": "<!-- one -->",
}


@pytest.mark.parametrize("name", [DRAFT, SOURCES])
@pytest.mark.parametrize("html", HTML.values(), ids=HTML.keys())
def test_raw_html_fails(repo: Path, name: str, html: str) -> None:
    path = repo / name
    path.write_text(path.read_text(encoding="utf-8") + f"\n{html}\n", encoding="utf-8")
    assert run_check(repo) == (1, f"FAIL: {name} has raw HTML, use only Markdown\n")


def test_a_web_address_in_angle_brackets_and_html_in_code_pass(repo: Path) -> None:
    text = DRAFT_TEXT + "\n<https://example.org> `<p>` word\n\n```\n<p>word</p>\n```\n"
    (repo / DRAFT).write_text(text, encoding="utf-8")
    assert run_check(repo) == (0, f"words: 18 of 1500\n{MARK_LINE}{OK}")


@pytest.mark.parametrize("name", [DRAFT, SOURCES])
@pytest.mark.parametrize("text", [None, "", " \n"], ids=["missing", "empty", "only spaces"])
def test_a_missing_or_empty_file_fails(repo: Path, name: str, text: str | None) -> None:
    (repo / name).unlink()
    if text is not None:
        (repo / name).write_text(text, encoding="utf-8")
    assert run_check(repo) == (1, f"FAIL: {name} is missing or empty\n")


NO_SOURCE = "fact 'A fact': no link to a repo file"


@pytest.mark.parametrize(
    ("name", "old", "new", "error"),
    [
        pytest.param(SOURCES, FACT_ROW, "", f"{SOURCES} has no row in the source table", id="the table has no row"),
        pytest.param(SOURCES, "[facts.md](facts.md#the-heading)", "facts.md", NO_SOURCE, id="a row has no link"),
        pytest.param(SOURCES, "facts.md#the-heading", "https://example.org", NO_SOURCE, id="only a web link"),
        pytest.param(SOURCES, "[facts.md](facts", "![facts.md](facts", NO_SOURCE, id="an image is not a source"),
        pytest.param(SOURCES, "facts.md#the-heading", "writeup.md", NO_SOURCE, id="the draft is not a source"),
        pytest.param(SOURCES, "facts.md#the-heading", "#sources", NO_SOURCE, id="the list is not a source"),
        pytest.param(
            SOURCES,
            "facts.md#the-heading",
            "no-such-file.md",
            f"{SOURCES}: the link 'no-such-file.md' has no file in the repo",
            id="a source file does not exist",
        ),
        pytest.param(
            SOURCES,
            "facts.md#the-heading",
            "facts%00.md",
            f"{SOURCES}: the link 'facts%00.md' has no file in the repo",
            id="the path of a source is not valid",
        ),
        pytest.param(
            SOURCES,
            "facts.md#the-heading",
            "facts.md#no-such-heading",
            f"{SOURCES}: the link 'facts.md#no-such-heading' has no heading",
            id="a source heading does not exist",
        ),
        pytest.param(
            SOURCES,
            "writeup.md#the-title",
            "writeup.md#no-such-section",
            f"{SOURCES}: the link 'writeup.md#no-such-section' has no heading",
            id="a section of the draft does not exist",
        ),
        pytest.param(
            DRAFT,
            "https://example.org/a",
            "no-such-file.md",
            f"{DRAFT}: the link 'no-such-file.md' has no file in the repo",
            id="a file that the draft links to does not exist",
        ),
    ],
)
def test_the_check_finds_the_fault(repo: Path, name: str, old: str, new: str, error: str) -> None:
    path = repo / name
    text = path.read_text(encoding="utf-8")
    assert text.count(old) == 1
    path.write_text(text.replace(old, new), encoding="utf-8")
    assert run_check(repo) == (1, f"words: 14 of 1500\n{MARK_LINE}FAIL: {error}\n")
