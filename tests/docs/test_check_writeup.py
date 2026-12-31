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


def test_the_words_in_html_blocks_count_separately(repo: Path) -> None:
    (repo / DRAFT).write_text(DRAFT_TEXT + "\n" + "<p>word</p>" * 1487 + "\n", encoding="utf-8")
    error = f"FAIL: {DRAFT} has 1501 words, the maximum is 1500\n"
    assert run_check(repo) == (1, f"words: 1501 of 1500\n{MARK_LINE}{error}")


def test_a_sign_alone_is_not_a_word(repo: Path) -> None:
    (repo / DRAFT).write_text(DRAFT_TEXT + "\n" + "word\n" * 1486 + "/\n", encoding="utf-8")
    assert run_check(repo) == (0, f"words: 1500 of 1500\n{MARK_LINE}{OK}")


@pytest.mark.parametrize(
    "html",
    ["<p hidden>two words</p>", "<div hidden><p>two</p> <img> words</div>", "<script>two words</script>"],
)
def test_hidden_text_does_not_count_but_the_text_after_it_does(repo: Path, html: str) -> None:
    (repo / DRAFT).write_text(DRAFT_TEXT + f"\n{html}\n\nword\n", encoding="utf-8")
    assert run_check(repo) == (0, f"words: 15 of 1500\n{MARK_LINE}{OK}")


def test_a_hidden_paragraph_with_no_end_tag_hides_only_itself(repo: Path) -> None:
    (repo / DRAFT).write_text(DRAFT_TEXT + "\n<p hidden>two words\n\nword\n", encoding="utf-8")
    assert run_check(repo) == (0, f"words: 15 of 1500\n{MARK_LINE}{OK}")


def test_an_html_link_is_a_source(repo: Path) -> None:
    html = SOURCES_TEXT.replace("[facts.md](facts.md#the-heading)", '<a href="facts.md#the-heading">facts.md</a>')
    assert html != SOURCES_TEXT
    (repo / SOURCES).write_text(html, encoding="utf-8")
    assert run_check(repo) == (0, f"words: 14 of 1500\n{MARK_LINE}{OK}")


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
        pytest.param(
            DRAFT,
            "[three](https://example.org/a)",
            '<a href="no-such-file.md">three</a>',
            f"{DRAFT}: the link 'no-such-file.md' has no file in the repo",
            id="an HTML link goes to a file that does not exist",
        ),
    ],
)
def test_the_check_finds_the_fault(repo: Path, name: str, old: str, new: str, error: str) -> None:
    path = repo / name
    text = path.read_text(encoding="utf-8")
    assert text.count(old) == 1
    path.write_text(text.replace(old, new), encoding="utf-8")
    assert run_check(repo) == (1, f"words: 14 of 1500\n{MARK_LINE}FAIL: {error}\n")
