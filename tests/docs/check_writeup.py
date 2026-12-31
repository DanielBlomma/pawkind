"""Checks docs/writeup.md, the draft of the Kaggle write-up, and docs/writeup-sources.md, its list of sources (B-134).

The script prints the number of words and each open mark [TO DO: ...] of the draft. An open mark is not a failure.
It fails (exit 1) in these cases:
- The draft or the list of sources is missing or empty. A list with no row in its source table is empty.
- One of the two files has raw HTML. The files need only Markdown, and HTML can hide text and links from this check.
- The draft has more than 1,500 words. The title, the headings, the tables and the marks count. A word has a letter or
  a digit.
- A row of the source table has no link to a repo file in the cell of the source. The draft and the list itself are
  not a source.
- A link is not a valid https address or a file in the repo, or its heading does not exist.

Run from the repository root: uv run --locked --project ml python tests/docs/check_writeup.py
The check uses no network. A person compares each fact with its source.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path
from urllib.parse import unquote

from check_submission import (
    check_link,
    item_rows,
    links,
    parse,
    repo_file,
    split_address,
    visible_text,
)
from markdown_it.token import Token

DRAFT = Path("docs/writeup.md")
SOURCES = Path("docs/writeup-sources.md")
HEADER = ["Fact", "Section", "Source"]
MAX_WORDS = 1500
MARK = re.compile(r"\[TO DO: [^\]]+\]")


def reader_text(tokens: list[Token]) -> str:
    """All the text that a reader sees. A line break and the end of a block separate two words."""
    blocks = []
    for token in tokens:
        parts = token.children if token.type == "inline" else [token]
        blocks.append("".join(" " if part.type.endswith("break") else part.content for part in parts or []))
    return " ".join(" ".join(blocks).split())


def count_words(text: str) -> int:
    return sum(any(char.isalnum() for char in word) for word in text.split())


def has_html(tokens: list[Token]) -> bool:
    parts = [part for token in tokens for part in [token, *(token.children or [])]]
    return any(part.type in ("html_block", "html_inline") for part in parts)


def is_source(link: str) -> bool:
    """True for a relative link that does not go to the draft or the list. The link check finds a missing file."""
    address = split_address(link)
    if address is None or address.scheme or address.netloc:
        return False
    return repo_file(SOURCES, unquote(address.path)) not in (DRAFT.resolve(), SOURCES.resolve())


def check_rows(sources: list[Token]) -> list[str]:
    rows = item_rows(sources, HEADER)
    if not rows:
        return [f"{SOURCES} has no row in the source table"]
    without = [row for row in rows if not any(is_source(link) for link in links([row[2]]))]
    return [f"fact {visible_text(row[0].children)!r}: no link to a repo file" for row in without]


def check(files: dict[Path, list[Token]]) -> list[str]:
    words = count_words(reader_text(files[DRAFT]))
    errors = [f"{DRAFT} has {words} words, the maximum is {MAX_WORDS}"] if words > MAX_WORDS else []
    errors += check_rows(files[SOURCES])
    for path, tokens in files.items():
        errors += [f"{path}: {error}" for link in links(tokens) if (error := check_link(path, link))]
    return errors


def unreadable(files: dict[Path, list[Token]]) -> list[str]:
    """The errors that make the word count and the link check not possible."""
    empty = [path for path in (DRAFT, SOURCES) if not count_words(reader_text(files.get(path, [])))]
    html = [path for path, tokens in files.items() if has_html(tokens)]
    errors = [f"{path} is missing or empty" for path in empty if path not in html]
    return errors + [f"{path} has raw HTML, use only Markdown" for path in html]


def main() -> int:
    files = {path: parse(path) for path in (DRAFT, SOURCES) if path.is_file()}
    errors = unreadable(files)
    if not errors:
        text = reader_text(files[DRAFT])
        print(f"words: {count_words(text)} of {MAX_WORDS}")
        for mark in MARK.findall(text):
            print(f"open: {mark}")
        errors = check(files)
    for error in errors:
        print(f"FAIL: {error}")
    if errors:
        return 1
    print(f"ok: {DRAFT} and {SOURCES}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
