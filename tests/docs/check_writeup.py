"""Checks docs/writeup.md, the draft of the Kaggle write-up, and docs/writeup-sources.md, its list of sources (B-134).

The script prints the number of words and each open mark [TO DO: ...] of the draft. An open mark is not a failure.
It fails (exit 1) in these cases:
- The draft or the list of sources is missing or empty. A list with no row in its source table is empty.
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
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

from check_submission import (
    MARKDOWN,
    check_link,
    item_rows,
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
# A tag of this list does not separate two words. Each other tag does, for example the end of a paragraph or a cell.
INLINE = {"a", "abbr", "b", "code", "del", "em", "i", "s", "small", "span", "strong", "sub", "sup", "u"}
# These elements have no end tag.
VOID = {"br", "col", "hr", "img", "input", "source", "wbr"}


class Page(HTMLParser):
    """The text and the links that a reader sees in the HTML of a Markdown text, also from HTML in the text."""

    def __init__(self, html: str) -> None:
        super().__init__()
        self.text = ""
        self.links: list[str] = []
        self.open: list[tuple[str, bool]] = []  # The open elements, and True for each one that the page hides.
        self.feed(html)
        self.close()
        self.text = " ".join(self.text.split())
        self.words = sum(any(char.isalnum() for char in word) for word in self.text.split())

    def add_text(self, text: str) -> None:
        self.text += "" if any(hidden for _, hidden in self.open) else text

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        if tag not in INLINE | VOID and self.open and self.open[-1][0] == "p":
            self.open.pop()  # A new block ends a paragraph that has no end tag.
        if tag not in VOID:
            self.open.append((tag, tag in ("script", "style") or "hidden" in values))
        self.add_text("" if tag in INLINE else f" {values.get('alt') or ''} ")
        if not any(hidden for _, hidden in self.open):
            self.links += [values[name] or "" for name in ("href", "src") if name in values]

    def handle_endtag(self, tag: str) -> None:
        tags = [name for name, _ in self.open]
        if tag in tags:
            del self.open[len(tags) - 1 - tags[::-1].index(tag) :]
        self.add_text("" if tag in INLINE else " ")

    def handle_data(self, data: str) -> None:
        self.add_text(data)


def read_page(path: Path) -> Page:
    return Page(MARKDOWN.render(path.read_text(encoding="utf-8", errors="replace")))


def is_source(link: str) -> bool:
    """True for a relative link that does not go to the draft or the list. The link check finds a missing file."""
    address = split_address(link)
    if address is None or address.scheme or address.netloc:
        return False
    return repo_file(SOURCES, unquote(address.path)) not in (DRAFT.resolve(), SOURCES.resolve())


def has_source(cell: Token) -> bool:
    html = MARKDOWN.renderer.render([cell], MARKDOWN.options, {})
    return any(is_source(link) for link in Page(html).links)


def check_rows() -> list[str]:
    rows = item_rows(parse(SOURCES), HEADER)
    if not rows:
        return [f"{SOURCES} has no row in the source table"]
    return [f"fact {visible_text(row[0].children)!r}: no link to a repo file" for row in rows if not has_source(row[2])]


def check(pages: dict[Path, Page]) -> list[str]:
    words = pages[DRAFT].words
    errors = [f"{DRAFT} has {words} words, the maximum is {MAX_WORDS}"] if words > MAX_WORDS else []
    errors += check_rows()
    for path, page in pages.items():
        errors += [f"{path}: {error}" for link in page.links if (error := check_link(path, link))]
    return errors


def main() -> int:
    pages = {path: read_page(path) for path in (DRAFT, SOURCES) if path.is_file()}
    empty = [path for path in (DRAFT, SOURCES) if path not in pages or not pages[path].words]
    for path in empty:
        print(f"FAIL: {path} is missing or empty")
    if empty:
        return 1
    print(f"words: {pages[DRAFT].words} of {MAX_WORDS}")
    for mark in MARK.findall(pages[DRAFT].text):
        print(f"open: {mark}")
    errors = check(pages)
    for error in errors:
        print(f"FAIL: {error}")
    if errors:
        return 1
    print(f"ok: {DRAFT} and {SOURCES}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
