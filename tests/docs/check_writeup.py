"""Checks docs/writeup.md, the draft of the Kaggle write-up, and docs/writeup-sources.md, its list of sources (B-134).

The script prints the number of words and each open mark [TO DO: ...] of the draft. An open mark is not a failure.
It fails (exit 1) in these cases:
- The draft or the list of sources is missing or empty. A list with no row in its source table is empty.
- The draft has more than 1,500 words. The title, the headings, the tables and the marks count.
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

from check_submission import check_link, item_rows, links, parse, split_address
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


def is_source(link: str) -> bool:
    """True for a relative link to a file that is not the draft or the list of sources."""
    address = split_address(link)
    if address is None or address.scheme or address.netloc or not address.path:
        return False
    target = (SOURCES.parent / unquote(address.path)).resolve()
    return target not in (DRAFT.resolve(), SOURCES.resolve())


def check_rows(tokens: list[Token]) -> list[str]:
    rows = item_rows(tokens, HEADER)
    if not rows:
        return [f"{SOURCES} has no row in the source table"]
    without = [row for row in rows if not any(is_source(link) for link in links([row[2]]))]
    return [f"fact {reader_text([row[0]])!r}: no link to a repo file" for row in without]


def check(draft: list[Token], sources: list[Token]) -> list[str]:
    words = len(reader_text(draft).split())
    errors = [f"{DRAFT} has {words} words, the maximum is {MAX_WORDS}"] if words > MAX_WORDS else []
    errors += check_rows(sources)
    for path, tokens in ((DRAFT, draft), (SOURCES, sources)):
        errors += [f"{path}: {error}" for link in links(tokens) if (error := check_link(path, link))]
    return errors


def main() -> int:
    empty = [path for path in (DRAFT, SOURCES) if not path.is_file() or not reader_text(parse(path))]
    for path in empty:
        print(f"FAIL: {path} is missing or empty")
    if empty:
        return 1
    draft = parse(DRAFT)
    text = reader_text(draft)
    print(f"words: {len(text.split())} of {MAX_WORDS}")
    for mark in MARK.findall(text):
        print(f"open: {mark}")
    errors = check(draft, parse(SOURCES))
    for error in errors:
        print(f"FAIL: {error}")
    if errors:
        return 1
    print(f"ok: {DRAFT} and {SOURCES}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
